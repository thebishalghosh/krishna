<?php
session_start();

// --- CONFIG ---
$ADMIN_USER = 'admin';
$ADMIN_PASS = 'iskcon2025'; // Change this password after first login!
$CSV_FILE = 'donations.csv';

// --- HANDLE LOGOUT ---
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: admin_donations.php');
    exit;
}

// --- HANDLE LOGIN ---
$login_error = '';
if (isset($_POST['login'])) {
    $user = htmlspecialchars($_POST['username'] ?? '');
    $pass = htmlspecialchars($_POST['password'] ?? '');
    if ($user === $ADMIN_USER && $pass === $ADMIN_PASS) {
        $_SESSION['admin_logged_in'] = true;
        header('Location: admin_donations.php');
        exit;
    } else {
        $login_error = 'Invalid username or password.';
    }
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin - Donations Monitor</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body { background: #f8f9fa; }
        .admin-header {
            background: linear-gradient(90deg, #7b1831 0%, #ffd700 100%);
            color: #fff;
            padding: 32px 0 24px 0;
            margin-bottom: 32px;
            box-shadow: 0 4px 16px rgba(123,24,49,0.08);
        }
        .admin-header h2 {
            font-weight: 700;
            letter-spacing: 1px;
        }
        .admin-card {
            background: #fff;
            border-radius: 18px;
            box-shadow: 0 8px 32px rgba(123,24,49,0.07);
            padding: 2.5rem 2rem 2rem 2rem;
            margin-bottom: 32px;
        }
        .admin-table th, .admin-table td { font-size: 0.97rem; }
        .admin-table tbody tr:hover { background: #fff7e6; }
        .pagination { margin-bottom: 0; }
        .search-box { max-width: 300px; }
        .page-size-select { width: auto; display: inline-block; }
        .footer {
            background: #7b1831;
            color: #fff;
            text-align: center;
            padding: 18px 0 10px 0;
            border-radius: 0 0 18px 18px;
            font-size: 1rem;
            margin-top: 40px;
        }
        @media (max-width: 600px) {
            .admin-card { padding: 1.2rem 0.5rem; }
            .admin-header { padding: 24px 0 16px 0; }
        }
    </style>
</head>
<body>
    <div class="admin-header text-center">
        <h2>ISKCON Donations Admin Panel</h2>
        <div style="font-size:1.1rem;opacity:0.85;">Monitor and manage all donations securely</div>
    </div>
    
        <div class="admin-card">
<?php
// --- LOGIN FORM ---
if (empty($_SESSION['admin_logged_in'])) {
    echo '<div class="row justify-content-center"><div class="col-md-4">';
    if ($login_error) {
        echo '<div class="alert alert-danger">' . htmlspecialchars($login_error) . '</div>';
    }
    echo '<form method="post" class="card p-4 shadow border-0">';
    echo '<div class="mb-3"><label class="form-label">Username</label><input type="text" name="username" class="form-control" required autofocus></div>';
    echo '<div class="mb-3"><label class="form-label">Password</label><input type="password" name="password" class="form-control" required></div>';
    echo '<button type="submit" name="login" class="btn btn-maroon w-100" style="background:#7b1831;color:#fff;font-weight:600;">Login</button>';
    echo '</form></div></div>';
    echo '</div></div><div class="footer">ISKCON New Town &copy; ' . date('Y') . '</div></body></html>';
    exit;
}

// --- LOGOUT BUTTON ---
echo '<div class="mb-3 text-end"><a href="?logout=1" class="btn btn-outline-danger btn-sm">Logout</a></div>';

// --- READ CSV ---
$csv_data = [];
if (file_exists($CSV_FILE) && ($handle = fopen($CSV_FILE, 'r')) !== false) {
    while (($row = fgetcsv($handle)) !== false) {
        if (!empty(array_filter($row))) {
            $csv_data[] = $row;
        }
    }
    fclose($handle);
}

if (count($csv_data) < 2) {
    echo '<div class="alert alert-warning">No donations found.</div>';
    echo '</div></div><div class="footer">ISKCON New Town &copy; ' . date('Y') . '</div></body></html>';
    exit;
}

$csv_json = json_encode($csv_data);
?>
            <div class="row mb-3 align-items-center">
                <div class="col-md-6 mb-2 mb-md-0">
                    <input type="text" class="form-control search-box" id="searchInput" placeholder="Search donations...">
                </div>
                <div class="col-md-6 text-md-end">
                    <label for="pageSize" class="me-2">Rows per page:</label>
                    <select id="pageSize" class="form-select page-size-select d-inline-block" style="width:80px;">
                        <option>10</option>
                        <option>25</option>
                        <option>50</option>
                        <option>100</option>
                    </select>
                </div>
            </div>
            <div id="tableContainer"></div>
            <nav>
                <ul class="pagination justify-content-center mt-3" id="pagination"></ul>
            </nav>
        </div>
   
    <div class="footer">ISKCON New Town &copy; <?php echo date('Y'); ?></div>
    <script>
    const csvData = <?php echo $csv_json; ?>;
    const headers = csvData[0];
    const rows = csvData.slice(1);
    let currentPage = 1;
    let pageSize = 10;
    let filteredRows = rows;

    function renderTable() {
      const start = (currentPage - 1) * pageSize;
      const end = start + pageSize;
      let html = "<div class='table-responsive'><table class='table table-bordered table-striped table-hover admin-table'><thead><tr>";
      headers.forEach(h => { html += `<th>${h}</th>`; });
      html += "</tr></thead><tbody>";

      if (filteredRows.length === 0) {
          html += `<tr><td colspan="${headers.length}" class="text-center text-muted">No results found.</td></tr>`;
      } else {
          filteredRows.slice(start, end).forEach(row => {
              html += "<tr>" + row.map(col => `<td>${col}</td>`).join("") + "</tr>";
          });
      }

      html += "</tbody></table></div>";
      document.getElementById('tableContainer').innerHTML = html;
      renderPagination();
    }

    function renderPagination() {
      const totalPages = Math.ceil(filteredRows.length / pageSize) || 1;
      let html = "";

      if (totalPages > 1) {
          html += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(1); return false;">&laquo;</a></li>`;
          html += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(${currentPage - 1}); return false;">&lsaquo;</a></li>`;

          for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
              html += `<li class="page-item ${i === currentPage ? 'active' : ''}"><a class="page-link" href="#" onclick="gotoPage(${i}); return false;">${i}</a></li>`;
          }

          html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(${currentPage + 1}); return false;">&rsaquo;</a></li>`;
          html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}"><a class="page-link" href="#" onclick="gotoPage(${totalPages}); return false;">&raquo;</a></li>`;
      }

      document.getElementById('pagination').innerHTML = html;
    }

    function gotoPage(p) {
      currentPage = p;
      renderTable();
    }

    document.getElementById('searchInput').addEventListener('input', function () {
      const q = this.value.trim().toLowerCase();
      filteredRows = rows.filter(row => row.some(col => col.toLowerCase().includes(q)));
      currentPage = 1;
      renderTable();
    });

    document.getElementById('pageSize').addEventListener('change', function () {
      pageSize = parseInt(this.value);
      currentPage = 1;
      renderTable();
    });

    // Initial render
    renderTable();
    </script>
</body>
</html>
