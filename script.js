// ===== Mobile navigation =====
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', () => navMenu.classList.remove('active'));
    });
}

// ===== Smooth scrolling (hero buttons) =====
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) section.scrollIntoView({ behavior: 'smooth' });
}
window.scrollToSection = scrollToSection;

// ===== Footer year =====
document.querySelectorAll('.year').forEach(el => { el.textContent = new Date().getFullYear(); });

// ===== Booking form: sends the request to the Raymine EMR front desk =====
const BOOKING_URL = 'https://emr.rayminehealth.com/api/public/bookings';
const FRONT_DESK_WA = '2347075529758';
const form = document.querySelector('.appointment-form');

function todayLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function showStatus(html, kind) {
    const box = form.querySelector('.form-status');
    box.className = 'form-status ' + (kind || '');
    box.innerHTML = html;
}

function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function whatsappLink(d) {
    const dept = form.querySelector('select[name="department"]');
    const deptText = dept && dept.selectedIndex > 0 ? dept.options[dept.selectedIndex].text : '';
    const lines = [
        'Hello Raymine Hospital, I would like to book an appointment.',
        'Name: ' + d.full_name,
        'Phone: ' + d.phone,
        deptText ? 'For: ' + deptText : '',
        d.preferred_date ? 'Day: ' + d.preferred_date + (d.preferred_time ? ' at ' + d.preferred_time : '') : '',
        d.note ? 'Reason: ' + d.note : ''
    ].filter(Boolean);
    return 'https://wa.me/' + FRONT_DESK_WA + '?text=' + encodeURIComponent(lines.join('\n'));
}

if (form) {
    const dateInput = form.querySelector('input[name="preferred_date"]');
    if (dateInput) dateInput.min = todayLocal();

    form.querySelectorAll('input[required], select[required]').forEach(field => {
        field.addEventListener('blur', function () {
            this.classList.toggle('field-error', !this.value.trim());
        });
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(form));
        Object.keys(d).forEach(k => { d[k] = String(d[k] || '').trim(); });

        const missing = [];
        if (!d.full_name) missing.push('your name');
        if (!d.phone) missing.push('your phone number');
        if (!d.department) missing.push('what you need');
        if (!d.preferred_date) missing.push('a preferred day');
        if (missing.length) {
            showStatus('Please add ' + missing.join(', ') + '.', 'error');
            return;
        }

        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        showStatus('Sending your request…', 'info');

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const res = await fetch(BOOKING_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: d.full_name, phone: d.phone, email: d.email || null,
                    department: d.department, preferred_date: d.preferred_date,
                    preferred_time: d.preferred_time || null, note: d.note || null,
                    website: d.website || null
                }),
                signal: ctrl.signal
            });
            clearTimeout(timer);
            if (res.ok) {
                const first = d.full_name.split(' ')[0];
                showStatus('Thank you, ' + esc(first) + '. We have your request and our front desk will call or WhatsApp you on ' +
                    esc(d.phone) + ' to confirm the time.', 'success');
                form.reset();
                if (dateInput) dateInput.min = todayLocal();
            } else if (res.status === 400 || res.status === 422 || res.status === 429) {
                let msg = 'Please check the form and try again.';
                try { const j = await res.json(); if (typeof j.detail === 'string') msg = j.detail; } catch (err) { /* keep default */ }
                showStatus(esc(msg), 'error');
            } else {
                throw new Error('server ' + res.status);
            }
        } catch (err) {
            clearTimeout(timer);
            showStatus('We couldn’t reach our booking system just now. You can send the same request on WhatsApp instead: ' +
                '<a class="wa-inline" href="' + whatsappLink(d) + '" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> Send on WhatsApp</a>', 'error');
        } finally {
            btn.disabled = false;
        }
    });
}

// ===== Header shadow on scroll =====
const header = document.querySelector('.header');
if (header) {
    window.addEventListener('scroll', () => {
        header.classList.toggle('scrolled', window.scrollY > 100);
    });
}

// ===== Cards fade up as they come into view =====
const cards = document.querySelectorAll('.service-card, .doctor-card');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && cards.length && !reduceMotion) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    cards.forEach(card => { card.classList.add('reveal'); observer.observe(card); });
}
