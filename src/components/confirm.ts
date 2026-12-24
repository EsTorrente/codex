/** Themed stand-in for the browser's confirm and alert boxes. Resolves true when accepted. */
export function ask(message: string, action = 'Delete', cancel = true) {
  return new Promise<boolean>((done) => {
    const d = document.createElement('dialog');
    d.className = 'modal card confirm';
    d.innerHTML = `<form method="dialog"><span aria-hidden="true">✦</span><p></p><div>${cancel ? '<button class="btn btn--ghost" value="no" autofocus>Cancel</button>' : ''}<button class="btn ${cancel ? 'btn--ghost btn--delete' : 'btn--primary'}" value="yes"></button></div></form>`;
    d.querySelector('p')!.textContent = message;
    d.querySelector('[value=yes]')!.textContent = action;
    d.onclose = () => { d.remove(); done(d.returnValue === 'yes'); };
    document.body.append(d);
    d.onclick = (e) => {
      const r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close('no');
    };
    d.showModal();
  });
}
