// Header transparent quand on descend dans la page
const entete = document.querySelector('header');
const majEntete = () => entete.classList.toggle('defile', window.scrollY > 40);
window.addEventListener('scroll', majEntete, { passive: true });
majEntete();

// Curseur : une simple étoile (olive quand on survole quelque chose de cliquable)
const curseur = document.querySelector('.curseur');
if (curseur && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  document.documentElement.classList.add('curseur-actif');
  const cliquable = 'a,button,label,summary,.carte,.step-image,.project-image';
  let cx = 0, cy = 0, enAttente = false, visible = false;
  // la position est mise à jour une seule fois par image affichée : aucun retard
  const placer = () => {
    curseur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    enAttente = false;
  };
  addEventListener('mousemove', e => {
    cx = e.clientX; cy = e.clientY;
    if (!enAttente) { enAttente = true; requestAnimationFrame(placer); }
    if (!visible) { visible = true; curseur.style.opacity = 1; }
  }, { passive: true });
  // le survol d'un lien est détecté seulement quand on change d'élément (et non à chaque mouvement)
  document.addEventListener('mouseover', e => {
    curseur.classList.toggle('sur-lien', !!(e.target.closest && e.target.closest(cliquable)));
  }, { passive: true });
  document.addEventListener('mouseleave', () => { visible = false; curseur.style.opacity = 0; });
  addEventListener('mousedown', () => curseur.classList.add('appui'));
  addEventListener('mouseup', () => curseur.classList.remove('appui'));
}

// Page projet : légère inclinaison des images quand on les survole
if (matchMedia('(hover:hover)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  document.querySelectorAll('.step-image, .project-image').forEach(cadre => {
    const im = cadre.querySelector('img');
    cadre.addEventListener('mousemove', e => {
      const r = cadre.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      im.style.transform = `perspective(900px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg) scale(1.03)`;
    });
    cadre.addEventListener('mouseleave', () => im.style.transform = '');
  });
}

// Les éléments apparaissent en entrant dans l'écran et disparaissent en sortant
const aApparaitre = document.querySelectorAll('.rev');
if ('IntersectionObserver' in window) {
  const obs = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('vu', e.isIntersecting)), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  aApparaitre.forEach(el => obs.observe(el));
} else {
  aApparaitre.forEach(el => el.classList.add('vu'));
}

// Menu mobile
const burger = document.querySelector('.burger'), menu = document.querySelector('.nav ul');
burger.addEventListener('click', () => {
  const ouvert = menu.classList.toggle('ouvert');
  burger.setAttribute('aria-expanded', ouvert);
});

// Filtres projets (page d'accueil uniquement)
const boutons = document.querySelectorAll('.filtres button');
boutons.forEach(b => b.addEventListener('click', () => {
  boutons.forEach(x => x.classList.remove('actif'));
  b.classList.add('actif');
  document.querySelectorAll('.carte').forEach(c => {
    c.hidden = b.dataset.filtre !== 'tous' && !c.dataset.categorie.split(' ').includes(b.dataset.filtre);
  });
}));

// Fenêtre de détail d'un projet
const fenetre = document.getElementById('detail');
if (fenetre) {
  document.querySelectorAll('.carte').forEach(c => c.addEventListener('click', () => {
    fenetre.querySelector('.vignette').innerHTML = c.querySelector('.vignette').innerHTML;
    fenetre.querySelector('.tag').textContent = c.dataset.tag;
    fenetre.querySelector('h3').textContent = c.querySelector('h3').textContent;
    fenetre.querySelector('p').textContent = c.dataset.description;
    fenetre.querySelector('a.voir').href = c.dataset.lien;
    fenetre.showModal();
  }));
  fenetre.querySelector('.fermer').addEventListener('click', () => fenetre.close());
  fenetre.addEventListener('click', e => { if (e.target === fenetre) fenetre.close(); });
}

// Pop-up de contact (remplace la page contact) : s'ouvre depuis tous les liens "#contact"
const contactPopup = document.getElementById('contact-popup');
if (contactPopup) {
  const MAIL = 'ambre.fontani@hotmail.com';
  const ouvrirContact = () => { if (!contactPopup.open) contactPopup.showModal(); };

  document.addEventListener('click', e => {
    const lien = e.target.closest && e.target.closest('a[href$="#contact"]');
    if (!lien) return;
    e.preventDefault();
    menu.classList.remove('ouvert');
    burger.setAttribute('aria-expanded', false);
    ouvrirContact();
  });

  // arrivée depuis une autre page via index.html#contact
  if (location.hash === '#contact') ouvrirContact();
  contactPopup.addEventListener('close', () => {
    if (location.hash === '#contact') history.replaceState(null, '', location.pathname + location.search);
  });

  contactPopup.querySelector('.x').addEventListener('click', () => contactPopup.close());
  contactPopup.addEventListener('click', e => { if (e.target === contactPopup) contactPopup.close(); });

  const copier = contactPopup.querySelector('.copier');
  copier.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(MAIL); copier.textContent = 'Adresse copiée ✓'; }
    catch (err) { copier.textContent = MAIL; }
    setTimeout(() => { copier.textContent = 'Copier l’adresse'; }, 2000);
  });
}

// Aperçu des images en grand (page projet) : clic sur une image
const zoomables = [...document.querySelectorAll('.step-image img, .project-image img')];
if (zoomables.length) {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Aperçu de l’image');
  box.innerHTML = '<button class="lb-fermer" aria-label="Fermer">✕</button><button class="lb-prec" aria-label="Image précédente">←</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-suiv" aria-label="Image suivante">→</button>';
  document.body.appendChild(box);
  const grande = box.querySelector('img'), legende = box.querySelector('figcaption');
  let courante = 0;
  const montrer = n => {
    courante = (n + zoomables.length) % zoomables.length;
    const im = zoomables[courante];
    grande.src = im.currentSrc || im.src;
    grande.alt = im.alt;
    legende.textContent = im.alt + '  ·  ' + (courante + 1) + ' / ' + zoomables.length;
  };
  const ouvrir = n => { montrer(n); box.hidden = false; document.body.style.overflow = 'hidden'; box.querySelector('.lb-fermer').focus(); };
  const fermer = () => { box.hidden = true; document.body.style.overflow = ''; };
  zoomables.forEach((im, n) => {
    im.tabIndex = 0;
    im.setAttribute('role', 'button');
    im.addEventListener('click', () => ouvrir(n));
    im.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(n); } });
  });
  box.querySelector('.lb-fermer').addEventListener('click', fermer);
  box.querySelector('.lb-prec').addEventListener('click', () => montrer(courante - 1));
  box.querySelector('.lb-suiv').addEventListener('click', () => montrer(courante + 1));
  box.addEventListener('click', e => { if (e.target === box) fermer(); });
  document.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') fermer();
    if (e.key === 'ArrowLeft') montrer(courante - 1);
    if (e.key === 'ArrowRight') montrer(courante + 1);
  });
}
