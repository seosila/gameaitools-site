# Advertising order workflow

Customers submit product details, receive an order reference, then immediately continue to the selected hosted Revolut Pro checkout. Basic Listing does not require payment. Public checkout URLs are fixed-price reusable links intentionally shared for this purpose; they are not API credentials.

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

## Owner operations

1. Check all seven Revolut Pro links are reusable ("Accept multiple payments"), fixed-price, EUR, and not expired. Where available, make the custom order reference field required. Ask buyers to use the same email address in both steps.
2. Formspree sends the request, selected package, amount and unique order reference with an unverified payment status. A form submission or screenshot is not evidence that a customer paid.
3. Match payment in Revolut Pro by amount, package, buyer email and reference where available; record the actual transaction ID. If unclear, contact buyer before delivering. Never infer payment success from the browser, page return or a form field.
4. Review the submitted website for relevance, accuracy, availability and campaign dates. For an eligible paid order, confirm receipt, deliverables and publication date by email.
5. For rejected submissions or unavailable services, issue a full refund to the original payment through Revolut within five business days of the decision, and notify buyer. Confirm status in Revolut. Refunds are manual, not automated. Keep sufficient funds available; check whether processing fees are retained.
6. For featured packages, reserve up to four concurrent homepage slots. Record start date and exclusive end date (start + 7, 30 or 90 calendar days); the launch bundle includes 30 days. Remove paid placement on expiry unless a new campaign is booked. Never mark editorial recommendations as paid unless they are paid.
7. Free submitted product links carry nofollow. Paid placements use sponsored links and visible disclosure.

## Launch checks

Verify merchant identification, business/tax documentation, applicable price and refund requirements, public checkout details, and intended payment link settings before accepting actual customer payments. Verify contact form delivery on the production origin; do not make test charges. This static website has no trusted payment webhook/API integration and cannot automatically verify or refund payments. Never store payment credentials in GitHub.
