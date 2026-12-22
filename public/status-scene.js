document.addEventListener('click', event => {
  if (event.target.closest('[data-office-back]') && history.length > 1) {
    event.preventDefault();
    history.back();
  }
});

class OfflinePage extends HTMLElement {
  connectedCallback() {
    this.standalone = this.hasAttribute('standalone');
    this.innerHTML = `
      <section class="offline-message">
        <div role="status">
          <h1></h1>
          <p></p>
        </div>
        <div class="offline-line" aria-hidden="true"></div>
        <button type="button" class="retry"></button>
      </section>`;
    this.retry = this.querySelector('.retry');
    this.retry.onclick = () => this.check();
    this.online = () => this.check(true);
    this.offline = () => this.reset();
    window.addEventListener('online', this.online);
    window.addEventListener('offline', this.offline);
    this.reset();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener('online', this.online);
    window.removeEventListener('offline', this.offline);
  }

  stop() {
    this.request?.abort();

    clearTimeout(this.timer);
    clearTimeout(this.poll);
    this.sequence = (this.sequence || 0) + 1;
  }

  reset() {
    this.stop();
    this.status('idle','You’re offline','We’ll reconnect automatically when your internet returns.');
    this.schedule();
  }

  schedule() {
    this.poll = setTimeout(() => {
      if (navigator.onLine && !document.hidden) this.check(true);
      else this.schedule();
    }, 12000);
  }

  status(state, title, message) {
    this.dataset.state = state;
    this.querySelector('h1').textContent = title;
    this.querySelector('p').textContent = message;
    this.retry.disabled = ['trying','connected'].includes(state);
    this.retry.textContent = state === 'trying' ? 'Checking…' : state === 'connected' ? 'Connected' : 'Retry';
  }

  async probe() {
    if (!navigator.onLine) return false;
    const controller = this.request = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),4500);
    try {
      // The worker deliberately does not cache this tiny same-origin file.
      const result = await fetch('/connection-check.txt',{cache:'no-store',signal:controller.signal});
      return result.ok && (await result.text()).trim() === 'dinterns-online';
    } catch { return false; }
    finally { clearTimeout(timeout); }
  }

  async check(automatic=false) {
    if (['connected','leaving'].includes(this.dataset.state)) return;
    this.stop();
    const sequence = this.sequence;
    if (!automatic) this.status('trying','Reconnecting…','Checking your connection to DInterns.');
    const [ok] = await Promise.all([this.probe(), new Promise(resolve=>setTimeout(resolve,automatic?0:600))]);
    if (sequence !== this.sequence) return;
    if (!ok || !navigator.onLine) {
      this.status('failed','Still offline','Check your Wi-Fi or mobile data and try again.');
      this.schedule();
      return;
    }
    this.status('connected','You’re back online!','Opening your page…');
    this.timer=setTimeout(()=>{
      this.dataset.state='leaving';
      this.timer=setTimeout(()=>{
        if (!this.standalone) this.closest('dialog')?.close();
        else if (location.pathname==='/offline.html') location.replace('/');
        else location.reload();
      },300);
    },1000);
  }
}
customElements.define('offline-page',OfflinePage);
