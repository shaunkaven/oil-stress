from oilstress.config.loader import load_config, validate_config


def test_repository_config_is_valid() -> None:
    errors = validate_config(load_config())

    assert errors == []


def test_registry_contains_core_metric_ids() -> None:
    config = load_config()

    assert "commercial_crude_ex_spr" in config.metrics
    assert "eia_open_data" in config.sources

