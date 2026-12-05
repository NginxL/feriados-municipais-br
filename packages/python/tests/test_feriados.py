from datetime import date

import pytest

from feriados_municipais_br import (
    MunicipioSemDados,
    dias_uteis,
    estados_disponiveis,
    feriados_estaduais,
    eh_dia_util,
    eh_feriado,
    feriados,
    feriados_municipais,
    feriados_nacionais,
    municipio,
    municipios_disponiveis,
    pascoa,
    somar_dias_uteis,
)

SAO_PAULO = 3550308


def test_pascoa():
    assert pascoa(2024) == date(2024, 3, 31)
    assert pascoa(2025) == date(2025, 4, 20)
    assert pascoa(2026) == date(2026, 4, 5)
    assert pascoa(2027) == date(2027, 3, 28)


def test_nacionais_respeitam_ano_de_inicio():
    assert date(2023, 11, 20) not in {f.data for f in feriados_nacionais(2023)}
    assert date(2024, 11, 20) in {f.data for f in feriados_nacionais(2024)}


def test_municipais_sao_paulo_2026():
    datas = [f.data.isoformat() for f in feriados_municipais(SAO_PAULO, 2026)]
    assert datas == ["2026-01-25", "2026-04-03", "2026-06-04", "2026-11-02", "2026-11-20"]
    assert all(f.fonte["url"].startswith("https://") for f in feriados_municipais(SAO_PAULO, 2026))


def test_feriados_sem_datas_repetidas():
    lista = feriados(SAO_PAULO, 2026)
    datas = [f.data for f in lista]
    assert len(set(datas)) == len(datas)
    assert next(f for f in lista if f.data == date(2026, 11, 20)).esfera == "nacional"


def test_dia_util():
    assert eh_feriado("2026-06-04", SAO_PAULO)
    assert not eh_dia_util("2026-06-04", SAO_PAULO)
    assert eh_dia_util(date(2026, 6, 5), SAO_PAULO)
    assert not eh_dia_util("2026-06-06", SAO_PAULO)
    assert dias_uteis("2026-01-01", "2026-01-31", SAO_PAULO) == 21
    assert somar_dias_uteis("2026-06-03", 1, SAO_PAULO) == date(2026, 6, 5)
    assert somar_dias_uteis("2026-06-05", -1, SAO_PAULO) == date(2026, 6, 3)


def test_municipio_sem_dados():
    assert municipio(1100205) is None
    with pytest.raises(MunicipioSemDados):
        feriados(1100205, 2026)
    assert len(municipios_disponiveis()) >= 1


def test_estaduais():
    assert "SP" in estados_disponiveis()
    assert [f.data for f in feriados_estaduais("SP", 2026)] == [date(2026, 7, 9)]
    f = next(x for x in feriados(SAO_PAULO, 2026) if x.data == date(2026, 7, 9))
    assert f.esfera == "estadual"
    assert not eh_dia_util("2026-07-09", SAO_PAULO)
    assert len(feriados(1302603, 2026)) > 0
    with pytest.raises(MunicipioSemDados):
        feriados_estaduais("AM", 2026)
