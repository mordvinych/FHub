(function () {
  try {
    if (localStorage.getItem('fhub-theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
