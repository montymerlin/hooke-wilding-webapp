/* The "news by email" sign-up.
 *
 * Put <div data-subscribe></div> inside a <section class="subscribe"> with subscribe.css and this file,
 * and it draws the form. The heading and sentence beside it are written in each page.
 *
 * Sign-up isn't open yet. The form looks ready until someone uses it, then the button turns grey and
 * says "Coming soon". Nothing typed here is saved or sent. README.md says what to change to open it.
 */
(function () {
  "use strict";

  document.querySelectorAll("[data-subscribe]").forEach((place, index) => {
    const id = "subscribeEmail" + (index || "");
    place.innerHTML = `
      <form class="subscribe__form" novalidate>
        <label class="subscribe__label" for="${id}">Your email address</label>
        <div class="subscribe__row">
          <input class="input" id="${id}" type="email" autocomplete="email" maxlength="120" placeholder="you@example.com" aria-describedby="${id}Note" />
          <button class="btn subscribe__button" type="submit">Subscribe</button>
        </div>
        <p class="subscribe__note" id="${id}Note" role="status">You can unsubscribe at any time.</p>
      </form>`;

    const form = place.querySelector("form");
    const input = place.querySelector("input");
    const button = place.querySelector("button");
    const note = place.querySelector(".subscribe__note");

    function comingSoon() {
      if (button.getAttribute("aria-disabled")) return;
      // aria-disabled, not disabled, so that a keyboard can still reach the button and hear why.
      button.setAttribute("aria-disabled", "true");
      button.textContent = "Coming soon";
      note.textContent = "Sign-up isn’t open yet, so nothing is sent or saved.";
    }

    input.addEventListener("focus", comingSoon);
    input.addEventListener("input", comingSoon); // autofill can type without focusing
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      comingSoon();
    });
  });
})();
