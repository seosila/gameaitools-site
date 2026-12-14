# Advertising launch workflow

This is a request-first flow, not an instant checkout. The submission form uses the existing Formspree endpoint. Its package field has stable IDs:

| ID | Package | EUR |
| --- | --- | --- |
| basic | Basic Listing | 0 |
| premium | Premium Listing | 29 |
| featured-7 | Featured Tool – 7 Days | 19 |
| featured-30 | Featured Tool – 30 Days | 49 |
| featured-90 | Featured Tool – 90 Days | 119 |
| guest-post | Sponsored Guest Post | 39 |
| sponsored-article | Sponsored Article | 69 |
| launch | Product Launch Package | 119 |

1. Review the submitted website for relevance and verify contact details as needed.
2. Confirm deliverables, dates, eligibility, applicable price/tax information and cancellation/refund conditions. Keep a record of the accepted request.
3. For paid packages, send the matching Revolut Pro payment link privately from the owner's approved link list. Never put reusable checkout URLs into the public site or GitHub repository. The website does not take card details or automatically verify payments.
4. Verify actual receipt in Revolut before publishing. A screenshot or email alone is not proof of receipt.
5. For featured packages, reserve up to four concurrent homepage slots. Record the start date and exclusive end date (start + 7, 30 or 90 calendar days); the launch bundle includes 30 days. Remove paid placement on expiry unless a new campaign is booked. Never mark editorial recommendations as paid unless they are paid.
6. Free submitted product links carry nofollow. Paid placements use sponsored links and visible disclosure.

## Release gate

The public site currently deploys with GitHub Pages. Before commercial launch, migrate to a host permitted for commercial use and verify the live custom domain, forms, privacy/merchant disclosures, applicable business/tax requirements, and payment/refund process. Do not merge this advertising branch into the live Pages deployment before that gate is resolved. No test payment is required to review the static pages.
