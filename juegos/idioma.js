if (localStorage.getItem('y3st.lang') === 'en') {
  document.documentElement.lang = 'en';
  document.querySelectorAll('[data-en]').forEach(node => { node.textContent = node.dataset.en; });
  document.title = document.querySelector('h1').textContent + ' · Y3st';
}
