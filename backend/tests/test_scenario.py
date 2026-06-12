from oilstress.derive.scenario import calculate_weeks_to_floor, run_scenario
from oilstress.models.scenario import ScenarioInput


def test_weeks_to_floor_returns_none_when_building() -> None:
    assert calculate_weeks_to_floor(450.0, 400.0, -1.0) is None


def test_weeks_to_floor_returns_zero_when_already_at_floor() -> None:
    assert calculate_weeks_to_floor(390.0, 400.0, 2.0) == 0.0


def test_run_scenario_converts_daily_shocks_to_weekly_draw() -> None:
    result = run_scenario(
        ScenarioInput(
            current_inventory_mmbbl=450.0,
            floor_mmbbl=400.0,
            baseline_draw_mmbbl_per_week=2.0,
            import_loss_mbd=1.0,
            spr_release_mbd=0.25,
            export_reduction_mbd=0.25,
            demand_response_mbd=0.0,
        )
    )

    assert result.adjusted_draw_mmbbl_per_week == 5.5
    assert round(result.weeks_to_floor or 0, 2) == 9.09
    assert result.buffer_mmbbl == 50.0

