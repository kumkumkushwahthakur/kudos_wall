
function ManageRoles() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <span className="page-eyebrow">ACCESS CONTROL</span>
          <h1>Manage Roles</h1>
          <p>Manage member and administrator permissions.</p>
        </div>
      </div>

      <div className="content-card">
        <div className="section-heading">
          <h2>Role Management</h2>
          <span>Organisation access</span>
        </div>

        <div className="role-list">
          <div className="role-item">
            <div>
              <h3>Member</h3>
              <p>Give, receive, react and report kudos.</p>
            </div>
            <span className="role-badge">member</span>
          </div>

          <div className="role-item">
            <div>
              <h3>Campus Admin</h3>
              <p>Review reports for their own campus.</p>
            </div>
            <span className="role-badge">campus_admin</span>
          </div>

          <div className="role-item">
            <div>
              <h3>Org Admin</h3>
              <p>Manage campuses, roles and weekly digests.</p>
            </div>
            <span className="role-badge">org_admin</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManageRoles;
