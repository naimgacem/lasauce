"""Category schemas."""

from __future__ import annotations

import uuid

from pydantic import BaseModel, ConfigDict, computed_field

from app.core.rewards import reward_for


class CategorySummary(BaseModel):
    """Compact category reference embedded in item responses."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str

    @computed_field  # type: ignore[prop-decorator]
    @property
    def reward_dzd(self) -> int:
        """The Sabtou reward for this category, in whole DZD."""
        return reward_for(self.slug)


class CategoryRead(BaseModel):
    """A category node with its nested children (returned by GET /categories)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    parent_id: uuid.UUID | None
    name: str
    slug: str
    children: list[CategoryRead] = []

    @computed_field  # type: ignore[prop-decorator]
    @property
    def reward_dzd(self) -> int:
        """The Sabtou reward for this category, in whole DZD."""
        return reward_for(self.slug)


CategoryRead.model_rebuild()
