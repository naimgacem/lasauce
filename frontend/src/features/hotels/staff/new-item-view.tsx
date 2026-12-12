"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useRouter } from "@/i18n/navigation";
import { ROUTES } from "@/lib/routes";
import type { FoundItemPayload } from "@/types/hotel";
import { useAddFoundItemPhotos, useCreateFoundItem } from "../hooks/use-hotel-staff";
import { useHotelContext } from "./hotel-context";
import { ItemForm } from "./item-form";

export function NewItemView() {
  const t = useTranslations("hotelStaff.newItem");
  const router = useRouter();
  const { hotelId } = useHotelContext();
  const create = useCreateFoundItem(hotelId);
  const upload = useAddFoundItemPhotos(hotelId);

  async function submit(payload: FoundItemPayload, photos: File[]) {
    let itemId: string;
    try {
      const item = await create.mutateAsync(payload);
      itemId = item.id;
      toast.success(t("logged", { reference: item.reference }));
    } catch {
      return; //  The mutation already showed the error; the form keeps its values.
    }
    if (photos.length > 0) {
      try {
        await upload.mutateAsync({ itemId, files: photos });
      } catch {
        //  The item exists; its page lets staff try the photos again.
      }
    }
    router.push(ROUTES.staffItem(hotelId, itemId));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2">
        <Link href={ROUTES.staffRegister(hotelId)}>
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          {t("back")}
        </Link>
      </Button>
      <PageHeader title={t("title")} description={t("description")} />
      <Card>
        <CardContent className="p-5 sm:p-6">
          <ItemForm
            withPhotos
            pending={create.isPending || upload.isPending}
            submitLabel={t("submit")}
            onSubmit={submit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
