import frappe


@frappe.whitelist()
def get_my_defaults():
	return {
		"company": frappe.defaults.get_user_default("Company"),
		"warehouse": frappe.defaults.get_user_default("Warehouse"),
		"roles": frappe.get_roles(),
	}


@frappe.whitelist()
def can_edit_workflow_doc(doctype, name):
	"""Same rule as Desk's frappe.workflow.is_read_only: write permission plus a
	role listed in the workflow state's allow_edit."""
	doc = frappe.get_doc(doctype, name)
	if doc.docstatus != 0 or not doc.has_permission("write"):
		return False
	wf = frappe.db.get_value("Workflow", {"document_type": doctype, "is_active": 1}, ["name", "workflow_state_field"], as_dict=True)
	if not wf:
		return True
	roles = frappe.get_all(
		"Workflow Document State",
		filters={"parent": wf.name, "state": doc.get(wf.workflow_state_field)},
		pluck="allow_edit",
	)
	return bool(set(roles) & set(frappe.get_roles()))
