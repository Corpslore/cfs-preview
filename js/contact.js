// Contact form: preselect the topic from ?topic=, and when a delivery endpoint is
// set, post it in the background and confirm on the page instead of leaving the site.
(function () {
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;

  var topic = new URLSearchParams(location.search).get('topic');
  var select = form.querySelector('[data-topic]');
  if (topic && select && select.querySelector('option[value="' + topic + '"]')) {
    select.value = topic;
  }
  var subject = form.querySelector('input[name="_subject"]');
  function setSubject() {
    if (subject && select) subject.value = 'Website request: ' + select.options[select.selectedIndex].text;
  }
  var urgent = form.querySelector('.contact__urgent');
  var sendButton = form.querySelector('button[type="submit"]');
  function emergencyMode() {
    var on = select && select.value === 'emergency';
    if (urgent) urgent.hidden = !on;
    if (sendButton) sendButton.hidden = on;
    Array.prototype.forEach.call(form.querySelectorAll('label'), function (el) {
      if (!el.querySelector('[data-topic]')) el.hidden = on;
    });
  }
  if (select) { select.addEventListener('change', function () { setSubject(); emergencyMode(); }); setSubject(); emergencyMode(); }

  var action = form.getAttribute('action') || '#';
  if (action === '#') return;   // not connected yet; the on-page note says so

  var done = form.querySelector('.contact__done');
  var fail = form.querySelector('.contact__fail');
  var button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function (e) {
    if (!window.fetch || !window.FormData) return;   // plain post, provider shows its own thank-you page
    e.preventDefault();
    button.disabled = true;
    button.textContent = 'Sending';
    fail.hidden = true;
    fetch(action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .then(function () {
        Array.prototype.forEach.call(form.querySelectorAll('label, button, .contact__note'), function (el) { el.hidden = true; });
        done.hidden = false;
        done.focus && done.setAttribute('tabindex', '-1');
        done.focus();
      })
      .catch(function () {
        button.disabled = false;
        button.textContent = 'Send';
        fail.hidden = false;
      });
  });
})();
