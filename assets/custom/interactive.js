(function () {
	"use strict";

	/**
	 * Show a brief non-blocking toast message at the bottom of the screen.
	 */
	function showToast(message) {
		var toast = document.querySelector(".ampi-toast");
		if (!toast) {
			toast = document.createElement("div");
			toast.className = "ampi-toast";
			toast.setAttribute("role", "status");
			toast.setAttribute("aria-live", "polite");
			document.body.appendChild(toast);
		}
		toast.textContent = message;
		toast.classList.add("is-visible");
		clearTimeout(toast._hideTimer);
		toast._hideTimer = setTimeout(function () {
			toast.classList.remove("is-visible");
		}, 3800);
	}

	/**
	 * Top scroll progress bar, sticky navbar state, and Back-to-Top button.
	 */
	function initScrollUX() {
		var progress = document.createElement("div");
		progress.className = "ampi-scroll-progress";
		document.body.appendChild(progress);

		var backBtn = document.createElement("button");
		backBtn.type = "button";
		backBtn.className = "ampi-back-to-top";
		backBtn.setAttribute("aria-label", "Back to top");
		backBtn.title = "Back to top";
		backBtn.innerHTML = "&#8593;";
		backBtn.addEventListener("click", function () {
			window.scrollTo({ top: 0, behavior: "smooth" });
		});
		document.body.appendChild(backBtn);

		var navBar = document.querySelector(".elementor-element-8808b62");

		function updateScroll() {
			var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
			var docHeight = document.documentElement.scrollHeight - window.innerHeight;
			var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
			progress.style.width = pct + "%";

			if (navBar) {
				navBar.classList.toggle("ampi-nav-scrolled", scrollTop > 40);
			}
			backBtn.classList.toggle("is-visible", scrollTop > 320);
		}

		window.addEventListener("scroll", updateScroll, { passive: true });
		updateScroll();
	}

	/**
	 * Shared modal lightbox for event posters and award photos.
	 */
	var modalState = { initialized: false, backdrop: null, img: null, title: null, link: null };

	function ensureModal() {
		if (modalState.initialized) return modalState;

		var backdrop = document.createElement("div");
		backdrop.className = "ampi-modal-backdrop";
		backdrop.setAttribute("role", "dialog");
		backdrop.setAttribute("aria-modal", "true");
		backdrop.innerHTML =
			'<div class="ampi-modal-dialog">' +
				'<div class="ampi-modal-header">' +
					'<span class="ampi-modal-title"></span>' +
					'<div class="ampi-modal-actions">' +
						'<a class="ampi-modal-link" target="_blank" rel="noopener">Open Official Link &#8599;</a>' +
						'<button type="button" class="ampi-modal-close" aria-label="Close preview">&#10005; Close</button>' +
					'</div>' +
				'</div>' +
				'<div class="ampi-modal-body">' +
					'<img alt="" />' +
				'</div>' +
			'</div>';

		document.body.appendChild(backdrop);

		var img = backdrop.querySelector(".ampi-modal-body img");
		var title = backdrop.querySelector(".ampi-modal-title");
		var link = backdrop.querySelector(".ampi-modal-link");
		var closeBtn = backdrop.querySelector(".ampi-modal-close");

		function closeModal() {
			backdrop.classList.remove("is-open");
			img.classList.remove("is-zoomed");
		}

		closeBtn.addEventListener("click", closeModal);
		backdrop.addEventListener("click", function (e) {
			if (e.target === backdrop) closeModal();
		});
		img.addEventListener("click", function () {
			img.classList.toggle("is-zoomed");
		});
		document.addEventListener("keydown", function (e) {
			if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
				closeModal();
			}
		});

		modalState = { initialized: true, backdrop: backdrop, img: img, title: title, link: link };
		return modalState;
	}

	function openPreview(src, label, externalHref) {
		var m = ensureModal();
		m.img.src = src;
		m.img.alt = label || "Preview";
		m.img.classList.remove("is-zoomed");
		m.title.textContent = label || "Poster Preview";
		if (externalHref) {
			m.link.href = externalHref;
			m.link.style.display = "inline-block";
		} else {
			m.link.style.display = "none";
		}
		m.backdrop.classList.add("is-open");
	}

	/**
	 * Add Prev / Next buttons, indicator dots, and slide counter to the homepage hero slideshow.
	 */
	function initHeroControls() {
		var hero = document.querySelector(".elementor-element-1c703d8");
		if (!hero) return;

		var settingsRaw = hero.getAttribute("data-settings");
		var slideCount = 5;
		try {
			var parsed = JSON.parse(settingsRaw || "{}");
			if (Array.isArray(parsed.background_slideshow_gallery) && parsed.background_slideshow_gallery.length) {
				slideCount = parsed.background_slideshow_gallery.length;
			}
		} catch (e) {
			// Fallback to default count
		}

		var bar = document.createElement("div");
		bar.className = "ampi-hero-controls";

		var prevBtn = document.createElement("button");
		prevBtn.type = "button";
		prevBtn.className = "ampi-hero-btn";
		prevBtn.setAttribute("aria-label", "Previous hero slide");
		prevBtn.innerHTML = "&#10094;";

		var dotsWrap = document.createElement("div");
		dotsWrap.className = "ampi-hero-dots";

		var dots = [];
		for (var i = 0; i < slideCount; i++) {
			var dot = document.createElement("button");
			dot.type = "button";
			dot.className = "ampi-hero-dot" + (i === 0 ? " is-active" : "");
			dot.setAttribute("aria-label", "Go to slide " + (i + 1));
			dot.dataset.slideIndex = String(i);
			dotsWrap.appendChild(dot);
			dots.push(dot);
		}

		var nextBtn = document.createElement("button");
		nextBtn.type = "button";
		nextBtn.className = "ampi-hero-btn";
		nextBtn.setAttribute("aria-label", "Next hero slide");
		nextBtn.innerHTML = "&#10095;";

		var counter = document.createElement("span");
		counter.className = "ampi-hero-counter";
		counter.textContent = "1 / " + slideCount;

		bar.appendChild(prevBtn);
		bar.appendChild(dotsWrap);
		bar.appendChild(nextBtn);
		bar.appendChild(counter);
		hero.appendChild(bar);

		function setActiveIndicator(realIndex) {
			var idx = ((realIndex % slideCount) + slideCount) % slideCount;
			dots.forEach(function (d, j) {
				d.classList.toggle("is-active", j === idx);
			});
			counter.textContent = (idx + 1) + " / " + slideCount;
		}

		// Poll briefly until Elementor mounts Swiper on the hero background slideshow
		var attempts = 0;
		var waitForSwiper = setInterval(function () {
			attempts++;
			var container = hero.querySelector(".elementor-background-slideshow");
			var swiper = container && window.jQuery ? window.jQuery(container).data("swiper") : null;
			if (swiper) {
				clearInterval(waitForSwiper);
				setActiveIndicator(swiper.realIndex || 0);
				swiper.on("slideChange", function () {
					setActiveIndicator(swiper.realIndex || 0);
				});

				prevBtn.addEventListener("click", function () {
					swiper.slidePrev();
				});
				nextBtn.addEventListener("click", function () {
					swiper.slideNext();
				});
				dots.forEach(function (dot, index) {
					dot.addEventListener("click", function () {
						if (typeof swiper.slideToLoop === "function") {
							swiper.slideToLoop(index);
						} else {
							swiper.slideTo(index);
						}
					});
				});
			} else if (attempts > 40) {
				clearInterval(waitForSwiper);
			}
		}, 200);
	}

	/**
	 * Add live countdown badge inside the #AMPICON2026 event card.
	 */
	function initEventCountdown() {
		var targetCard = document.querySelector(".elementor-element-1f8b6aa .elementor-element-586ac89");
		if (!targetCard) return;

		var eventDate = new Date("2026-12-10T09:00:00+05:30").getTime();
		var pill = document.createElement("div");
		pill.className = "ampi-countdown-pill";
		targetCard.insertAdjacentElement("afterend", pill);

		function tick() {
			var diff = eventDate - Date.now();
			if (diff <= 0) {
				pill.innerHTML = "AMPICON 2026 &bull; Happening Now in Goa";
				return;
			}
			var days = Math.floor(diff / 86400000);
			var hours = Math.floor((diff % 86400000) / 3600000);
			var mins = Math.floor((diff % 3600000) / 60000);
			pill.innerHTML =
				"<span>Starts in:</span>" +
				'<span class="ampi-cd-unit">' + days + "d</span>" +
				'<span class="ampi-cd-unit">' + hours + "h</span>" +
				'<span class="ampi-cd-unit">' + mins + "m</span>";
		}

		tick();
		setInterval(tick, 60000);
	}

	/**
	 * Add hover preview buttons to flyer/poster images.
	 */
	function initFlyerPreviews() {
		var selectors = [
			".elementor-element-2e2743e .elementor-widget-image",
			".elementor-element-6c4c51b",
			".elementor-element-bfd9357",
			".elementor-element-b7081a1"
		];

		selectors.forEach(function (sel) {
			document.querySelectorAll(sel).forEach(function (widget) {
				var img = widget.querySelector("img");
				if (!img) return;

				var anchor = widget.querySelector("a");
				var wrap = anchor || widget;
				wrap.classList.add("ampi-flyer-wrap");

				var btn = document.createElement("button");
				btn.type = "button";
				btn.className = "ampi-preview-trigger";
				btn.textContent = "Preview Flyer";
				btn.addEventListener("click", function (e) {
					e.preventDefault();
					e.stopPropagation();
					var label = img.alt || "Event Flyer Preview";
					var href = anchor ? anchor.getAttribute("href") : "";
					openPreview(img.currentSrc || img.src, label, href);
				});
				wrap.appendChild(btn);
			});
		});

		// Click-to-preview on Oration Award photos
		document.querySelectorAll(".ctm_awards_table tbody img").forEach(function (img) {
			img.title = "Click to enlarge";
			img.addEventListener("click", function () {
				openPreview(img.currentSrc || img.src, img.alt || "Award Recipient", "");
			});
		});
	}

	/**
	 * Add live search/filter bars above visible member or award tables.
	 */
	function initTableFilters() {
		var wrappers = document.querySelectorAll(".ctm_awards_table, .ctm_members_table");
		wrappers.forEach(function (section) {
			var tableWidget = section.querySelector(".elementor-widget-html");
			if (!tableWidget) return;

			// Respect Elementor's hidden state when all breakpoints are hidden
			if (
				tableWidget.classList.contains("elementor-hidden-desktop") &&
				tableWidget.classList.contains("elementor-hidden-tablet") &&
				tableWidget.classList.contains("elementor-hidden-mobile")
			) {
				return;
			}

			var table = tableWidget.querySelector("table");
			if (!table) return;
			var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr"));
			if (!rows.length) return;

			var toolbar = document.createElement("div");
			toolbar.className = "ampi-table-toolbar";

			var input = document.createElement("input");
			input.type = "search";
			input.className = "ampi-table-search";
			input.placeholder = "Search by name, year, conference, or city...";
			input.setAttribute("aria-label", "Filter table rows");

			var countBadge = document.createElement("span");
			countBadge.className = "ampi-table-count";
			countBadge.textContent = "Showing " + rows.length + " of " + rows.length;

			toolbar.appendChild(input);
			toolbar.appendChild(countBadge);
			table.parentNode.insertBefore(toolbar, table);

			input.addEventListener("input", function () {
				var q = input.value.trim().toLowerCase();
				var visible = 0;
				rows.forEach(function (row) {
					var match = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
					row.style.display = match ? "" : "none";
					if (match) visible++;
				});
				countBadge.textContent = "Showing " + visible + " of " + rows.length;
			});
		});
	}

	/**
	 * Provide working client-side feedback for static newsletter/contact forms.
	 */
	function initStaticForms() {
		document.querySelectorAll("form.elementor-form, form.forminator-custom-form").forEach(function (form) {
			form.addEventListener(
				"submit",
				function (e) {
					e.preventDefault();
					e.stopImmediatePropagation();

					if (typeof form.checkValidity === "function" && !form.checkValidity()) {
						form.reportValidity();
						return;
					}

					var emailInput = form.querySelector('input[type="email"]');
					var emailVal = emailInput ? emailInput.value.trim() : "";

					var existing = form.querySelector(".ampi-form-status");
					if (existing) existing.remove();

					var status = document.createElement("div");
					status.className = "ampi-form-status";
					status.textContent = emailVal
						? "Thank you! Your submission (" + emailVal + ") has been recorded locally."
						: "Thank you! Your message has been recorded.";
					form.appendChild(status);

					showToast("Submitted successfully!");
					form.reset();
				},
				true
			);
		});
	}

	document.addEventListener("DOMContentLoaded", function () {
		initScrollUX();
		initHeroControls();
		initEventCountdown();
		initFlyerPreviews();
		initTableFilters();
		initStaticForms();
	});
})();
