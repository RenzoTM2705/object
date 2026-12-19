// Mismo idioma que el configurador: el guardado o, si no hay, el del navegador.
;(function () {
  var saved = null
  try {
    saved = localStorage.getItem('object:idioma')
  } catch {
    // Sin acceso al almacenamiento: se usa el idioma del navegador.
  }
  var locale = saved || ((navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'es' : 'en')
  if (locale !== 'en') return
  document.documentElement.lang = 'en'
  document.title = 'OBJECT · Page not found'
  document.querySelectorAll('[data-en]').forEach(function (el) {
    el.textContent = el.getAttribute('data-en')
  })
})()
