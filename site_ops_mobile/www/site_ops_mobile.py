import frappe

no_cache = 1


def get_context():
	if frappe.session.user == "Guest":
		path = frappe.local.request.path if getattr(frappe.local, "request", None) else "/site_ops_mobile"
		frappe.local.flags.redirect_location = "/login?redirect-to=" + frappe.utils.quote(path, safe="/")
		raise frappe.Redirect

	frappe.db.commit()
	context = frappe._dict()
	context.boot = {
		"frappe_version": frappe.__version__,
		"csrf_token": frappe.sessions.get_csrf_token(),
	}
	return context
