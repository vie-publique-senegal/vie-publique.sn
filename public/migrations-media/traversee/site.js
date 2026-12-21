// Mode site : ?site=1 (page /migrations/traversee de vie-publique.sn, qui montre ce récit
// dans un cadre). Ajoute un lien de retour vers le tableau de bord, ouvert dans la page
// qui contient le cadre. Sans ce paramètre (bornes, ouverture directe) rien ne change.
(() => {
  if (new URLSearchParams(location.search).get('site') !== '1' || KIOSK) return;
  document.body.classList.add('site');
  const a = document.createElement('a');
  a.id = 'exit';
  a.href = '/migrations';
  a.target = '_top';
  a.setAttribute('aria-label', 'Retour au tableau de bord de l’Observatoire');
  a.innerHTML = '← <span class="long">Tableau de bord</span><span class="court">Retour</span>';
  document.querySelector('header div').prepend(a);
})();
