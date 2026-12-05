function retryPage() {
  window.location.reload();
}

document.getElementById('offline-retry').addEventListener('click', retryPage);
window.addEventListener('online', retryPage, { once: true });
