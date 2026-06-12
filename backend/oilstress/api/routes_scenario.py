"""Scenario API routes."""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from oilstress.derive.scenario import run_scenario
from oilstress.models.constants import Confidence
from oilstress.models.scenario import ScenarioInput

router = APIRouter(tags=["scenario"])


class ScenarioRequest(BaseModel):
    """API request for the initial crude-balance scenario model."""

    current_inventory_mmbbl: float = Field(ge=0)
    floor_mmbbl: float = Field(ge=0)
    baseline_draw_mmbbl_per_week: float
    import_loss_mbd: float = 0
    spr_release_mbd: float = 0
    export_reduction_mbd: float = 0
    demand_response_mbd: float = 0


@router.post("/scenario")
def scenario(request: ScenarioRequest) -> dict[str, object]:
    """Calculate a scenario response labeled as scenario output."""

    result = run_scenario(ScenarioInput(**request.model_dump()))
    return {
        "source_confidence": Confidence.SCENARIO,
        "adjusted_draw_mmbbl_per_week": result.adjusted_draw_mmbbl_per_week,
        "weeks_to_floor": result.weeks_to_floor,
        "buffer_mmbbl": result.buffer_mmbbl,
        "caveat": "Scenario outputs are assumptions, not forecasts.",
    }

