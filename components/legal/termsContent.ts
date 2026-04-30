export const TERMS_VERSION = '2026.04.26';
export const TERMS_EFFECTIVE_DATE = '26 April 2026';

export const TERMS_OF_SERVICE = `
# Terms of Service & Privacy Notice

**Effective date:** ${TERMS_EFFECTIVE_DATE}
**Version:** ${TERMS_VERSION}

This document explains how GymFlow works, what information we collect about you, and what you can do about it. We've written it in plain English so you can actually read it. By signing up or using the app, you're agreeing to what's set out below.

This document is concidered a template for development puposes and has not been reviewed by a contract review soliciter. It is based off a auto generated one that can be found at https://www.termsfeed.com/live/2f6b816d-9b84-43b3-a57e-3c40256e111c

When testing this app users will be given a fake account that holds no personally identifyable data.

## 1. Who we are

GymFlow is run by Carl Rhys Owen-Booth, who is responsible for your data under UK GDPR.

- **Email:** carl@owenbooth.com
- **Post:** 12 Cwm Road, Dyserth, LL18 6BB

If you have questions about anything in this document, email is the best way to reach us.

## 2. Using the app

GymFlow is used to manage gym access, book classes and events, and record attendance. To use it, you must:

- Be 18 years of age or older.
- Be a current member or staff member of GymFlow.
- Provide accurate information when you sign up.
- Not attempt to access other people's accounts or interfere with how the app works.

We may close your account if you break these rules or if your membership ends.

## 3. What we collect

When you sign up and use the app, we hold the following:

- **Account details:** your name, date of birth, sex, phone number, and email. Your password is also stored, but it's hashed — neither we nor staff can read it.
- **Membership information:** your role (member, trainer, staff, or admin), whether your membership is active, and when it expires.
- **Activity data:** when you check in, which staff member scanned you, and which classes or events you've signed up for.
- **Technical data:** basic information about your device and app version, used for diagnostics and security.

We do not collect payment details, location data, or biometric information. We ask for your sex during signup so staff can identify you correctly, and it isn't used for anything else.

## 4. Why we're allowed to process your data

UK GDPR requires us to have a lawful basis for processing your information. Ours are:

- **Consent** (Article 6(1)(a)) — where we ask for your permission for something optional. You can withdraw consent whenever you like.
- **Contract** (Article 6(1)(b)) — to provide the service you signed up for.
- **Legal obligation** (Article 6(1)(c )) — where the law requires us to keep certain records, for example for tax or health and safety.
- **Legitimate interests** (Article 6(1)(f)) — keeping the gym safe, preventing misuse, and improving the app. You can object to processing on this basis at any time.

More information on the article in questions is here https://gdpr-info.eu/art-6-gdpr

## 5. Who can see your data

- **You** can see and edit your own profile.
- **Staff, trainers, and administrators** can see the information needed to run the gym — your name, membership status, and attendance. They cannot see your password.
- **No one else.** We don't sell your data, share it with advertisers, or pass it to third parties, except where the law requires it or through the processors listed in Section 7.

## 6. How we protect your data

Your data is stored on servers run by Supabase, hosted in the EU. The safeguards we use include:

- Row-level security at the database, so people can only see data they're authorised to access — not just enforced by the app.
- One-way hashed passwords, which means even we can't read them.
- Regular reviews of who can access what.

No system is completely secure. If a breach affects your personal data, we'll tell you and report it within the time limits set by UK GDPR.

## 7. Services we rely on

Two third parties help us run the app. They only process your data on our behalf:

- **Supabase** — database and authentication hosting. https://supabase.com/privacy
- **Expo** — app update delivery. https://expo.dev/privacy

## 8. How long we keep your data

While your account is active, we keep your data. When you leave or delete your account:

- Profile information is removed immediately.
- Any other apperances of your uuid, for example, attendance will be anonymised immediately. 

## 9. Your rights

Under UK GDPR, you have the right to:

- **Withdraw consent** — (Article 7) whenever consent is the basis for processing.
- **Access** — (Article 15) request a copy of the data we hold about you.
- **Rectification** — (Article 16) correct anything inaccurate.
- **Erasure** — (Article 17) ask us to delete your data.
- **Restriction** — (Article 18) ask us to pause certain kinds of processing.
- **Portability** — (Article 20) receive your data in a format you can take elsewhere.
- **Object** — (Article 21) push back on processing we do under legitimate interests.

To use any of these, email carl@owenbooth.com. We'll respond within one month.

## 10. Cookies and tracking

The app doesn't use advertising cookies or cross-app tracking. We store a login token on your device so you stay signed in between sessions, and it's cleared when you log out.

## 11. Children

GymFlow isn't intended for anyone under 18. If you believe a child under 18 has signed up, contact us and we'll delete the account.

## 12. Changes to this document

We may update these terms from time to time. If a change is significant, we'll tell you in the app and ask you to read and accept the new version before continuing.

## 13. Limitation of liability

To the extent the law allows, we're not responsible for:

- Data loss caused by things outside our reasonable control.
- Problems caused by misuse of the app.

## 14. Governing law

These terms are governed by the laws of England and Wales.

## 15. Contact

For questions about these terms or to use any of your rights under Section 9:

- **Email:** carl@owenbooth.com
- **Post:** 12 Cwm Road, Dyserth, LL18 6BB
- **Data Protection contact:** Carl Rhys Owen-Booth

By creating an account or continuing to use GymFlow, you confirm that you've read this document, understood it, and agree to it.
`.trim();