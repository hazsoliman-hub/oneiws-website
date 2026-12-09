/* OneIWS website settings. Edit these values; the build never overwrites this file.

   email      Where access and demo requests go by email when the product tour service is off.
   accessApi  Base URL of the product tour service (the site's own /api). The website asks it whether it is
              configured; until it is, access requests go by email. Set null to always use email.
   demoApi    URL that receives Book a Demo requests as JSON. Leave null to send them by email. */
window.ONEIWS = {
  email: "support@oneiws.com",
  accessApi: "/api",
  demoApi: null
};
