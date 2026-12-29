const menu = document.querySelector('aside details');
const mobile = matchMedia('(max-width:850px)');
menu.open = !mobile.matches;
const links = [...menu.querySelectorAll('a')];
const headings = links.map(link => document.getElementById(link.hash.slice(1)));
let current;
function highlight() {
  const index = headings.findLastIndex(el => el.getBoundingClientRect().top <= 80);
  if (current === index) return;
  links[current]?.removeAttribute('aria-current');
  current = index;
  if (index < 0) return;
  const link = links[index];
  link.setAttribute('aria-current','location');
  if (!mobile.matches && menu.open) {
    const top = link.offsetTop;
    if (top < menu.scrollTop || top + link.offsetHeight > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = top - 70;
  }
}
addEventListener('scroll', highlight, {passive:true});
highlight();
const dialog = document.querySelector('dialog');
const photo = dialog.querySelector('img');
for (const img of document.querySelectorAll('article img')) {
  function zoom() {
    photo.src = img.src;
    photo.alt = img.alt;
    dialog.showModal();
    dialog.scrollTo(0, 0);
  }
  img.addEventListener('click',zoom);
  img.addEventListener('keydown',e=>{
    if (e.key==='Enter'||e.key===' ') {
      e.preventDefault();
      zoom();
    }
  });
}
dialog.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>photo.removeAttribute('src'));
