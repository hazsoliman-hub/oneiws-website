/* OneIWS website settings. Edit these values; the build never overwrites this file.

   email      Where access and demo requests go.
   accessApi  Base URL of the verification service that sends one-time codes for the product tour,
              for example "https://access.oneiws.com/api". Leave null to collect access requests by email.
              Before you switch it on, update the privacy notice (src/build.py) to cover online verification.
   demoApi    URL that receives Book a Demo requests as JSON. Leave null to send them by email. */
window.ONEIWS = {
  email: "hazem.hassan@oneiws.com",
  accessApi: null,
  demoApi: null
};
