"""Feriados municipais do Brasil por código IBGE, com a lei de cada feriado como fonte."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from functools import lru_cache
from importlib.resources import files
from typing import Any, Dict, List, Optional, Union

__all__ = [
    "Feriado",
    "MunicipioSemDados",
    "pascoa",
    "municipio",
    "municipios_disponiveis",
    "feriados_nacionais",
    "feriados_municipais",
    "feriados",
    "eh_feriado",
    "eh_dia_util",
    "dias_uteis",
    "somar_dias_uteis",
    "VERSAO_DADOS",
]

_BASE: Dict[str, Any] = json.loads(
    files("feriados_municipais_br").joinpath("data/feriados.json").read_text(encoding="utf-8")
)
VERSAO_DADOS: str = _BASE["versao_dados"]

# Lei nº 662/1949 (redação da Lei nº 10.607/2002), Lei nº 6.802/1980 e Lei nº 14.759/2023.
_NACIONAIS = [
    ((1, 1), "Confraternização Universal", "Lei nº 662/1949", None),
    ((4, 21), "Tiradentes", "Lei nº 662/1949", None),
    ((5, 1), "Dia do Trabalho", "Lei nº 662/1949", None),
    ((9, 7), "Independência do Brasil", "Lei nº 662/1949", None),
    ((10, 12), "Nossa Senhora Aparecida", "Lei nº 6.802/1980", 1980),
    ((11, 2), "Finados", "Lei nº 662/1949", None),
    ((11, 15), "Proclamação da República", "Lei nº 662/1949", None),
    ((11, 20), "Dia Nacional de Zumbi e da Consciência Negra", "Lei nº 14.759/2023", 2024),
    ((12, 25), "Natal", "Lei nº 662/1949", None),
]

Data = Union[date, str]


class MunicipioSemDados(LookupError):
    """O município ainda não tem dados na base."""


@dataclass(frozen=True)
class Feriado:
    data: date
    nome: str
    esfera: str  # "nacional" ou "municipal"
    fonte: Dict[str, str] = field(default_factory=dict, compare=False, hash=False)


def _data(valor: Data) -> date:
    if isinstance(valor, date):
        return valor
    return date.fromisoformat(valor)


def pascoa(ano: int) -> date:
    """Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher)."""
    a, b, c = ano % 19, ano // 100, ano % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mes = (h + l - 7 * m + 114) // 31
    dia = (h + l - 7 * m + 114) % 31 + 1
    return date(ano, mes, dia)


def _vale(desde: Optional[int], ate: Optional[int], ano: int) -> bool:
    return (desde is None or ano >= desde) and (ate is None or ano <= ate)


def municipio(ibge: Union[int, str]) -> Optional[Dict[str, Any]]:
    """Dados do município (nome, UF e feriados cadastrados) ou None se ainda não houver dados."""
    return _BASE["municipios"].get(str(int(ibge)))


def municipios_disponiveis() -> List[Dict[str, Any]]:
    """Municípios com dados: [{"ibge", "municipio", "uf"}]."""
    return [
        {"ibge": m["ibge"], "municipio": m["municipio"], "uf": m["uf"]}
        for m in _BASE["municipios"].values()
    ]


def feriados_nacionais(ano: int) -> List[Feriado]:
    return [
        Feriado(date(ano, mes, dia), nome, "nacional", {"norma": norma})
        for (mes, dia), nome, norma, desde in _NACIONAIS
        if _vale(desde, None, ano)
    ]


def feriados_municipais(ibge: Union[int, str], ano: int) -> List[Feriado]:
    """Feriados municipais do ano. Lança MunicipioSemDados se o município ainda não tiver dados."""
    m = municipio(ibge)
    if m is None:
        raise MunicipioSemDados(
            f"Ainda não temos dados do município {ibge}. "
            "Contribua: https://github.com/phsa7/feriados-municipais-br"
        )
    p = pascoa(ano)
    lista = []
    for f in m["feriados"]:
        if not _vale(f.get("desde"), f.get("ate"), ano):
            continue
        if "data" in f:
            mes, dia = (int(x) for x in f["data"].split("-"))
            d = date(ano, mes, dia)
        else:
            d = p + timedelta(days=f["pascoa"])
        lista.append(Feriado(d, f["nome"], "municipal", f["fonte"]))
    return sorted(lista, key=lambda x: x.data)


def feriados(ibge: Union[int, str], ano: int) -> List[Feriado]:
    """Feriados nacionais e municipais do ano, em ordem de data.

    Se um feriado municipal cai no mesmo dia de um nacional, fica só o nacional.
    Feriados estaduais ainda não estão incluídos.
    """
    nac = feriados_nacionais(ano)
    datas = {f.data for f in nac}
    mun = [f for f in feriados_municipais(ibge, ano) if f.data not in datas]
    return sorted(nac + mun, key=lambda x: x.data)


@lru_cache(maxsize=1024)
def _datas_feriado(ibge: int, ano: int) -> frozenset:
    return frozenset(f.data for f in feriados(ibge, ano))


def eh_feriado(data: Data, ibge: Union[int, str]) -> bool:
    d = _data(data)
    return d in _datas_feriado(int(ibge), d.year)


def eh_dia_util(data: Data, ibge: Union[int, str]) -> bool:
    """True se a data é de segunda a sexta e não é feriado nacional ou municipal."""
    d = _data(data)
    return d.weekday() < 5 and not eh_feriado(d, ibge)


def dias_uteis(inicio: Data, fim: Data, ibge: Union[int, str]) -> int:
    """Quantidade de dias úteis entre inicio e fim, incluindo as duas pontas."""
    d, f = _data(inicio), _data(fim)
    total = 0
    while d <= f:
        if eh_dia_util(d, ibge):
            total += 1
        d += timedelta(days=1)
    return total


def somar_dias_uteis(data: Data, n: int, ibge: Union[int, str]) -> date:
    """Soma (ou subtrai, se negativo) n dias úteis a partir da data."""
    d = _data(data)
    passo = timedelta(days=-1 if n < 0 else 1)
    faltam = abs(n)
    while faltam > 0:
        d += passo
        if eh_dia_util(d, ibge):
            faltam -= 1
    return d
