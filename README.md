# Abu Sayed Russell: Portfolio

The personal portfolio of **Abu Sayed Russell**, a full-stack WordPress, Laravel and Shopify developer from Bangladesh with 9+ years of experience.

**Live site:** [abusayedrussell.com](https://abusayedrussell.com/)

![Abu Sayed Russell, WordPress, Laravel and Shopify developer](assets/og-card.png)

## Overview

A single-page site written by hand in HTML, CSS and JavaScript, with a small PHP mailer for the contact form. There is no framework, no build step and no package to install. Fonts and libraries are stored in the project, so the page does not depend on a CDN.

## Features

- **Responsive layout** for phones, tablets and desktops, including phones held sideways
- **Scroll animation** with GSAP and ScrollTrigger, and smooth scrolling with Lenis
- **Project showcase** with card and index views, plus a filterable project list
- **Case study** that scrolls sideways on desktop and stacks on smaller screens
- **Code samples** in tabs, with long lines that wrap to fit the screen
- **Contact form** with inline validation, a spam trap and a branded HTML email
- **SEO** with a canonical URL, link previews, structured data and a sitemap

## Built with

| Area | Tools |
| --- | --- |
| Front end | HTML5, CSS3, vanilla JavaScript |
| Animation | [GSAP](https://gsap.com/) 3.12.5, ScrollTrigger, [Lenis](https://github.com/darkroomengineering/lenis) 1.3.30 |
| Contact form | PHP and SMTP, without PHPMailer or Composer |
| Fonts | Fira Sans Condensed, Urbanist, JetBrains Mono |

## Getting started

You need PHP 7.4 or newer with the `mbstring` and `openssl` extensions. PHP is only used by the contact form.

1. Clone the project:

   ```bash
   git clone https://github.com/abusayedrussell/portfolio.git
   cd portfolio
   ```

2. Create your private email settings:

   ```bash
   cp send-mail-smtp.example.php send-mail-smtp.php
   ```

3. Start a local server:

   ```bash
   php -S localhost:8000
   ```

4. Open [http://localhost:8000](http://localhost:8000).

## Contact form setup

1. Open `send-mail-smtp.php` and set `SMTP_USER` and `SMTP_PASS`. For Gmail, turn on 2-Step Verification and use an [app password](https://support.google.com/accounts/answer/185833), not your normal password.
2. Open `send-mail.php` and set `TO_EMAIL` to the address that should receive messages.
3. On a live site, set `ALLOWED_ORIGIN` in `send-mail.php` to your domain, so other sites cannot post to the form.

> **Important:** `send-mail-smtp.php` holds a real login. It is listed in `.gitignore` and must never be committed.

## Project structure

```text
portfolio/
├── index.html                    Main page
├── thanks.html                   Thank-you page, used when JavaScript is off
├── send-mail.php                 Checks the form and sends the message
├── send-mail-smtp.example.php    Example email settings, safe to share
├── email-template.php            Design of the email
├── robots.txt                    Rules for search engines
├── sitemap.xml                   Page list for search engines
├── Abu_Sayed_Russell_Resume.pdf  Résumé download
└── assets/
    ├── css/styles.css            All styles
    ├── js/app.js                 All page behaviour and animation
    ├── fonts/                    Local web fonts
    ├── texture/                  Background textures
    ├── vendor/                   GSAP, ScrollTrigger and Lenis
    └── work/                     Portrait and project covers
```

## Customising

| To change | Edit |
| --- | --- |
| Colours and fonts | The variables at the top of `assets/css/styles.css` |
| Page text | `index.html` |
| The "More projects" list | The project list in `assets/js/app.js` |
| The animation on/off button | `data-animation-button` on the `<html>` tag in `index.html`: `show` or `hide` |
| The domain | Every `https://abusayedrussell.com/` in `index.html`, `robots.txt` and `sitemap.xml` |

After editing the CSS or JavaScript, raise the version number in `index.html` and `thanks.html` (for example `styles.css?v=43` to `?v=44`) so visitors get the new file.

## Deployment

Upload the project to any host that runs PHP. Because `send-mail-smtp.php` is not in the repository, create it on the server as well, or the contact form will not work. Static hosts such as GitHub Pages can show the page but cannot run the form.

## Contact

- **Website:** [abusayedrussell.com](https://abusayedrussell.com/)
- **LinkedIn:** [abusayedrussell](https://www.linkedin.com/in/abusayedrussell/)
- **WordPress.org:** [rsrussell](https://profiles.wordpress.org/rsrussell/)
- **Products:** [webpies.com](https://webpies.com/)

## License

© 2026 Md. Abu Sayed Russell. All rights reserved. The design, text, images and résumé may not be reused without permission. GSAP, Lenis and the fonts belong to their owners and keep their own licenses.
