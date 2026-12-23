import type { Tortuga } from '../game/tortuga';

/** Charla con Jack Vencejo en el muelle de la Isla de la Tortuga. */
export function charla(t: Tortuga): string {
  const k = t.talk, list = k.ask ? `<ul class="trato">${t.bill.map(({ m, have, need, ok }) => `<li class="${ok ? 'si' : ''}"><i style="background:${m.color}"></i><b>${m.name}</b><em class="num">${have}/${need}</em>${ok ? '' : `<span>${m.from}</span>`}</li>`).join('')}</ul>` : '';
  return `<header><div><h2>Jack Vencejo</h2><small>Capitán sin barco, por ahora</small></div></header><div class="hojas"><p class="dice">${k.line}</p>${list}${k.deal ? '<button class="precio" data-do="trato" data-nav>Echarlo todo al agua</button>' : ''}</div><footer><button class="sello" data-do="amar" data-nav>Volver a la mar</button></footer>`;
}
