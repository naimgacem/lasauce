"""Sabtou Hotels — getting an approved item back to its guest.

Three ways: at reception, through a person the guest names (both with a
six-digit pickup code checked by staff), or by courier, paid online in advance:
courier price + the 500 DZD Sabtou fee, of which 150 DZD goes to the hotel.

Payment and courier are simulated in this prototype: "paying" records a paid
payment at once, and the shipment is booked with the simulated provider.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import secrets
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.core.hotels import (
    HOTEL_SHARE_DZD,
    PICKUP_CODE_DIGITS,
    PICKUP_MAX_FAILED,
    QUOTE_TTL_HOURS,
    SABTOU_RETURN_FEE_DZD,
)
from app.models.hotel import Hotel
from app.models.hotel_item import HotelFoundItem
from app.models.hotel_request import HotelRequest
from app.models.hotel_return import HotelPayout, HotelReturn, HotelShipment
from app.models.notification import NotificationType
from app.models.payment import Payment
from app.models.user import User
from app.schemas.hotel_request import (
    CourierChoice,
    CourierRate,
    CourierRates,
    EarningsRead,
    PickupCodeIssued,
    PickupVerify,
    ReturnChoice,
    ReturnRead,
    StaffReturnSummary,
)
from app.services.hotels import courier
from app.services.hotels.hotel_service import HotelMembership
from app.services.hotels.request_service import add_event, notify_staff, return_read, shipment_read

CHOOSABLE = ("awaiting_choice", "awaiting_pickup", "awaiting_payment")


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _code_hash(return_id: uuid.UUID, code: str) -> str:
    key = get_settings().JWT_SECRET_KEY.encode()
    return hmac.new(key, f"{return_id}:{code}".encode(), hashlib.sha256).hexdigest()


class ReturnService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def _load(self, return_id: uuid.UUID) -> HotelReturn:
        row = await self.session.execute(
            select(HotelReturn)
            .execution_options(populate_existing=True)
            .options(
                selectinload(HotelReturn.shipment),
                selectinload(HotelReturn.request),
                selectinload(HotelReturn.item),
                selectinload(HotelReturn.hotel),
            )
            .where(HotelReturn.id == return_id)
        )
        ret = row.scalar_one_or_none()
        if ret is None:
            raise NotFoundError("Return not found")
        return ret

    async def _for_request(self, req: HotelRequest) -> HotelReturn:
        row = await self.session.execute(
            select(HotelReturn.id).where(
                HotelReturn.request_id == req.id, HotelReturn.status != "canceled"
            )
        )
        return_id = row.scalar_one_or_none()
        if return_id is None:
            raise ConflictError("The hotel has not approved this request yet")
        return await self._load(return_id)

    # --- Guest -------------------------------------------------------------------------

    async def choose_pickup(self, req: HotelRequest, data: ReturnChoice) -> PickupCodeIssued:
        ret = await self._for_request(req)
        if ret.status not in CHOOSABLE:
            raise ConflictError("The return method can no longer change")
        code = "".join(secrets.choice("0123456789") for _ in range(PICKUP_CODE_DIGITS))
        ret.method = data.method
        ret.proxy_name = (data.proxy_name or "").strip() or None if data.method == "proxy" else None
        ret.status = "awaiting_pickup"
        ret.pickup_code_hash = _code_hash(ret.id, code)
        ret.pickup_code_issued_at = _now()
        ret.pickup_failed_attempts = 0
        ret.courier_price = ret.service_fee = ret.hotel_share = ret.total_amount = None
        ret.delivery_mode = None
        add_event(self.session, req, "return_chosen", actor="guest", data={"method": data.method})
        add_event(self.session, req, "pickup_code_issued", actor="system")
        await self.session.commit()
        return PickupCodeIssued(code=code, hotel_return=return_read(await self._load(ret.id)))

    async def courier_rates(self, req: HotelRequest, wilaya_code: int) -> CourierRates:
        hotel = await self.session.get(Hotel, req.hotel_id)
        assert hotel is not None
        if not hotel.courier_enabled:
            raise ConflictError("This hotel does not offer courier returns")
        rates = [
            CourierRate(
                delivery_mode=mode,
                courier_price=courier.price(mode, hotel.wilaya_code, wilaya_code),
                service_fee=SABTOU_RETURN_FEE_DZD,
                total_amount=courier.price(mode, hotel.wilaya_code, wilaya_code)
                + SABTOU_RETURN_FEE_DZD,
            )
            for mode in ("stopdesk", "home")
        ]
        return CourierRates(zone=courier.zone(hotel.wilaya_code, wilaya_code), rates=rates)

    async def choose_courier(self, req: HotelRequest, data: CourierChoice) -> ReturnRead:
        ret = await self._for_request(req)
        if ret.status not in CHOOSABLE:
            raise ConflictError("The return method can no longer change")
        if not ret.hotel.courier_enabled:
            raise ConflictError("This hotel does not offer courier returns")
        if ret.item.is_cash:
            raise ValidationError(
                "Cash is never sent by courier; collect it at reception",
                details={"reason": "cash_by_courier"},
            )
        mode = data.delivery_mode.value
        price = courier.price(mode, ret.hotel.wilaya_code, data.wilaya_code)
        ret.method = "courier"
        ret.status = "awaiting_payment"
        ret.proxy_name = None
        ret.pickup_code_hash = None
        ret.delivery_mode = mode
        ret.recipient_name = data.recipient_name.strip()
        ret.recipient_phone = data.recipient_phone.strip()
        ret.dest_wilaya_code = data.wilaya_code
        ret.dest_commune = data.commune.strip()
        ret.dest_address = (data.address or "").strip() or None
        ret.courier_provider = courier.PROVIDER
        ret.courier_price = price
        ret.service_fee = SABTOU_RETURN_FEE_DZD
        ret.hotel_share = HOTEL_SHARE_DZD
        ret.total_amount = price + SABTOU_RETURN_FEE_DZD
        ret.quote_expires_at = _now() + dt.timedelta(hours=QUOTE_TTL_HOURS)
        add_event(
            self.session,
            req,
            "return_chosen",
            actor="guest",
            data={"method": "courier", "total": ret.total_amount},
        )
        await self.session.commit()
        return return_read(await self._load(ret.id))  # type: ignore[return-value]

    async def pay(self, req: HotelRequest, payment_method: str) -> ReturnRead:
        """Simulated online payment (Edahabia/CIB through Chargily in production)."""
        ret = await self._for_request(req)
        if ret.status != "awaiting_payment" or ret.total_amount is None:
            raise ConflictError("Nothing to pay for this return")
        if ret.quote_expires_at and ret.quote_expires_at < _now():
            raise ConflictError("The price has expired; choose the courier again")
        now = _now()
        payment = Payment(
            purpose="hotel_return",
            hotel_return_id=ret.id,
            amount=ret.total_amount,
            status="paid",
            provider="simulated",
            provider_ref=f"sim_{uuid.uuid4().hex[:16]}",
            provider_payload={"method": payment_method, "simulated": True},
            paid_at=now,
        )
        self.session.add(payment)
        await self.session.flush()
        ret.status = "preparing"
        ret.paid_at = now
        ret.settled_payment_id = payment.id
        self.session.add(
            HotelShipment(
                return_id=ret.id,
                provider=courier.PROVIDER,
                tracking_number=courier.tracking_number(),
                delivery_mode=ret.delivery_mode or "stopdesk",
                handover_mode="courier_pickup",
                parcel_code=req.reference_code,
                status="booked",
                price=ret.courier_price or 0,
                events=[{"status": "booked", "at": now.isoformat()}],
                booked_at=now,
            )
        )
        add_event(
            self.session,
            req,
            "payment_received",
            actor="guest",
            data={"amount": ret.total_amount, "method": payment_method},
        )
        add_event(self.session, req, "shipment_booked", actor="system")
        await notify_staff(
            self.session,
            ret.hotel_id,
            type_=NotificationType.hotel_return,
            title=f"Colis à préparer : {req.reference_code}",
            body=f"Emballez {ret.item.reference} et remettez-le au coursier à la réception.",
            request_id=req.id,
        )
        await self.session.commit()
        return return_read(await self._load(ret.id))  # type: ignore[return-value]

    # --- Staff -------------------------------------------------------------------------

    def _summary(self, ret: HotelReturn) -> StaffReturnSummary:
        return StaffReturnSummary(
            id=ret.id,
            status=ret.status,
            method=ret.method,
            request_id=ret.request_id,
            request_reference=ret.request.reference_code,
            guest_name=ret.request.booking_name,
            item_reference=ret.item.reference,
            item_title=ret.item.title,
            storage_location=ret.item.storage_location,
            total_amount=ret.total_amount,
            hotel_share=ret.hotel_share,
            updated_at=ret.updated_at,
            shipment=shipment_read(ret),
        )

    async def staff_list(
        self, membership: HotelMembership, *, status: str | None
    ) -> list[StaffReturnSummary]:
        query = (
            select(HotelReturn)
            .options(
                selectinload(HotelReturn.shipment),
                selectinload(HotelReturn.request),
                selectinload(HotelReturn.item),
            )
            .where(HotelReturn.hotel_id == membership.hotel.id)
            .order_by(HotelReturn.updated_at.desc())
            .limit(100)
        )
        if status == "active":
            query = query.where(
                HotelReturn.status.in_(("awaiting_pickup", "preparing", "in_transit"))
            )
        elif status:
            query = query.where(HotelReturn.status == status)
        rows = await self.session.execute(query)
        return [self._summary(r) for r in rows.scalars()]

    async def _staff_return(self, membership: HotelMembership, return_id: uuid.UUID) -> HotelReturn:
        ret = await self._load(return_id)
        if ret.hotel_id != membership.hotel.id:
            raise NotFoundError("Return not found")
        return ret

    async def _complete(self, ret: HotelReturn, *, actor: str, user_id: uuid.UUID | None) -> None:
        now = _now()
        ret.status = "completed"
        ret.completed_at = now
        item = await self.session.get(HotelFoundItem, ret.item_id)
        assert item is not None
        item.status = "returned"
        item.returned_at = now
        req = ret.request
        req.status = "closed"
        req.closed_at = now
        if ret.method == "courier":
            ret.share_earned_at = now
        add_event(
            self.session,
            req,
            "delivered" if ret.method == "courier" else "collected",
            actor=actor,
            user_id=user_id,
        )

    async def verify_pickup(
        self, membership: HotelMembership, user: User, return_id: uuid.UUID, data: PickupVerify
    ) -> ReturnRead:
        ret = await self._staff_return(membership, return_id)
        if ret.status != "awaiting_pickup" or ret.pickup_code_hash is None:
            raise ConflictError("This return is not waiting for a pickup")
        if ret.pickup_failed_attempts >= PICKUP_MAX_FAILED:
            raise ConflictError(
                "Too many wrong codes; ask the guest for a new one", details={"reason": "locked"}
            )
        if not hmac.compare_digest(ret.pickup_code_hash, _code_hash(ret.id, data.code.strip())):
            ret.pickup_failed_attempts += 1
            await self.session.commit()
            raise ValidationError(
                "Wrong code",
                details={
                    "reason": "wrong_code",
                    "attempts_left": PICKUP_MAX_FAILED - ret.pickup_failed_attempts,
                },
            )
        if ret.method == "proxy" and not data.id_checked:
            raise ValidationError(
                "Check the identity of the person collecting", details={"reason": "id_unchecked"}
            )
        ret.collected_by_name = (data.collected_by_name or "").strip() or (
            ret.proxy_name if ret.method == "proxy" else ret.request.booking_name
        )
        ret.id_checked = data.id_checked
        await self._complete(ret, actor="staff", user_id=user.id)
        await self.session.commit()
        return return_read(await self._load(ret.id))  # type: ignore[return-value]

    async def hand_over(
        self, membership: HotelMembership, user: User, return_id: uuid.UUID
    ) -> ReturnRead:
        ret = await self._staff_return(membership, return_id)
        shipment = ret.shipment
        if ret.status != "preparing" or shipment is None or shipment.status != "booked":
            raise ConflictError("This parcel is not waiting for the courier")
        now = _now()
        shipment.status = "handed_over"
        shipment.handed_over_at = now
        shipment.events = [*shipment.events, {"status": "handed_over", "at": now.isoformat()}]
        ret.status = "in_transit"
        add_event(self.session, ret.request, "handed_over", actor="staff", user_id=user.id)
        await self.session.commit()
        return return_read(await self._load(ret.id))  # type: ignore[return-value]

    # --- Admin (simulated courier progress) ---------------------------------------------

    async def admin_list(self, *, status: str | None) -> list[StaffReturnSummary]:
        query = (
            select(HotelReturn)
            .options(
                selectinload(HotelReturn.shipment),
                selectinload(HotelReturn.request),
                selectinload(HotelReturn.item),
            )
            .where(HotelReturn.method == "courier")
            .order_by(HotelReturn.updated_at.desc())
            .limit(100)
        )
        if status:
            query = query.where(HotelReturn.status == status)
        rows = await self.session.execute(query)
        return [self._summary(r) for r in rows.scalars()]

    async def advance(self, return_id: uuid.UUID) -> ReturnRead:
        """Move a simulated parcel one step: what the courier's webhook will do."""
        ret = await self._load(return_id)
        shipment = ret.shipment
        if shipment is None or shipment.status in ("delivered", "failed", "canceled"):
            raise ConflictError("No parcel to advance")
        steps = ("booked", *courier.TRACKING_STEPS)
        nxt = steps[steps.index(shipment.status) + 1]
        now = _now()
        shipment.status = nxt
        shipment.events = [*shipment.events, {"status": nxt, "at": now.isoformat()}]
        if nxt == "handed_over":
            shipment.handed_over_at = now
            ret.status = "in_transit"
            add_event(self.session, ret.request, "handed_over", actor="system")
        elif nxt in ("in_transit", "out_for_delivery"):
            ret.status = "in_transit"
            add_event(self.session, ret.request, nxt, actor="system")
        else:
            shipment.delivered_at = now
            await self._complete(ret, actor="system", user_id=None)
        await self.session.commit()
        return return_read(await self._load(ret.id))  # type: ignore[return-value]

    # --- Earnings and payouts -----------------------------------------------------------

    async def earnings(self, hotel_id: uuid.UUID) -> EarningsRead:
        earned = await self.session.execute(
            select(func.coalesce(func.sum(HotelReturn.hotel_share), 0), func.count()).where(
                HotelReturn.hotel_id == hotel_id, HotelReturn.share_earned_at.is_not(None)
            )
        )
        earned_total, returns_count = earned.one()
        payouts = list(
            (
                await self.session.execute(
                    select(HotelPayout)
                    .where(HotelPayout.hotel_id == hotel_id)
                    .order_by(HotelPayout.paid_at.desc())
                )
            ).scalars()
        )
        paid_out = sum(p.amount for p in payouts)
        recent = await self.session.execute(
            select(HotelReturn)
            .options(
                selectinload(HotelReturn.shipment),
                selectinload(HotelReturn.request),
                selectinload(HotelReturn.item),
            )
            .where(HotelReturn.hotel_id == hotel_id, HotelReturn.share_earned_at.is_not(None))
            .order_by(HotelReturn.share_earned_at.desc())
            .limit(20)
        )
        return EarningsRead(
            earned_total=int(earned_total),
            paid_out_total=paid_out,
            balance=int(earned_total) - paid_out,
            returns_count=int(returns_count),
            payouts=[
                {
                    "id": str(p.id),
                    "amount": p.amount,
                    "returns_count": p.returns_count,
                    "method": p.method,
                    "reference": p.reference,
                    "paid_at": p.paid_at.isoformat(),
                }
                for p in payouts
            ],
            recent=[self._summary(r) for r in recent.scalars()],
        )

    async def record_payout(
        self, hotel_id: uuid.UUID, admin: User, *, method: str, reference: str
    ) -> EarningsRead:
        hotel = (
            await self.session.execute(select(Hotel).where(Hotel.id == hotel_id).with_for_update())
        ).scalar_one_or_none()
        if hotel is None:
            raise NotFoundError("Hotel not found")
        rows = list(
            (
                await self.session.execute(
                    select(HotelReturn)
                    .where(
                        HotelReturn.hotel_id == hotel_id,
                        HotelReturn.share_earned_at.is_not(None),
                        HotelReturn.payout_id.is_(None),
                    )
                    .with_for_update()
                )
            ).scalars()
        )
        if not rows:
            raise ConflictError("Nothing to pay out")
        payout = HotelPayout(
            hotel_id=hotel_id,
            amount=sum(r.hotel_share or 0 for r in rows),
            returns_count=len(rows),
            period_end=dt.date.today(),
            method=method,
            reference=reference.strip(),
            recorded_by=admin.id,
            paid_at=_now(),
        )
        self.session.add(payout)
        await self.session.flush()
        for r in rows:
            r.payout_id = payout.id
        await self.session.commit()
        return await self.earnings(hotel_id)
