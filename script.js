
// =====================================
// SIPAS - SISTEM PENGELOLAAN ARSIP SURAT
// Developed by Ibnu
// =====================================

// LOGIN
const USERNAME = "admin";
const PASSWORD = "admin123";

const loginPage = document.getElementById("loginPage");
const loadingPage = document.getElementById("loadingPage");
const mainApp = document.getElementById("mainApp");

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const error = document.getElementById("loginError");

    if (username === USERNAME && password === PASSWORD) {
        error.textContent = "";

        loginPage.classList.add("hidden");
        loadingPage.classList.remove("hidden");

        setTimeout(function() {
            loadingPage.classList.add("hidden");
            mainApp.classList.remove("hidden");
            renderAll();
        }, 2200);

    } else {
        error.textContent = "Username atau password salah!";
    }
});


// =====================================
// PENYIMPANAN DATA
// =====================================

let suratMasuk = JSON.parse(
    localStorage.getItem("sipas_masuk") || "[]"
);

let suratKeluar = JSON.parse(
    localStorage.getItem("sipas_keluar") || "[]"
);

function saveData() {
    localStorage.setItem(
        "sipas_masuk",
        JSON.stringify(suratMasuk)
    );

    localStorage.setItem(
        "sipas_keluar",
        JSON.stringify(suratKeluar)
    );
}


// =====================================
// NAVIGASI MENU
// =====================================

const navButtons = document.querySelectorAll(".nav-btn");

navButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        const page = button.dataset.page;
        showPage(page);
    });
});

function showPage(page) {
    document.querySelectorAll(".page").forEach(function(item) {
        item.classList.remove("active-page");
    });

    document.getElementById(page).classList.add("active-page");

    navButtons.forEach(function(button) {
        button.classList.remove("active");

        if (button.dataset.page === page) {
            button.classList.add("active");
        }
    });

    const titles = {
        dashboard: "Dashboard",
        masuk: "Surat Masuk",
        keluar: "Surat Keluar"
    };

    document.getElementById("pageTitle").textContent =
        titles[page];

    renderAll();
}


// =====================================
// MODAL TAMBAH SURAT
// =====================================

const modal = document.getElementById("modal");
const letterForm = document.getElementById("letterForm");

let currentType = "masuk";

document.getElementById("addMasuk").onclick = function() {
    openModal("masuk");
};

document.getElementById("addKeluar").onclick = function() {
    openModal("keluar");
};

function openModal(type, id = null) {
    currentType = type;
    letterForm.reset();

    document.getElementById("editId").value = "";
    document.getElementById("modalTitle").textContent =
        id ? "Edit Surat" : "Tambah Surat";

    document.getElementById("personLabel").textContent =
        type === "masuk" ? "Pengirim" : "Tujuan";

    document.getElementById("person").placeholder =
        type === "masuk"
        ? "Nama pengirim surat"
        : "Nama tujuan surat";

    if (id !== null) {
        const data = getData(type);
        const item = data.find(s => s.id === id);

        if (!item) return;

        document.getElementById("editId").value = id;
        document.getElementById("nomor").value = item.nomor;
        document.getElementById("person").value = item.person;
        document.getElementById("perihal").value = item.perihal;
        document.getElementById("tanggal").value = item.tanggal;
        document.getElementById("keterangan").value =
            item.keterangan || "";
    }

    modal.classList.remove("hidden");
}

function closeModal() {
    modal.classList.add("hidden");
}

document.getElementById("closeModal").onclick = closeModal;

modal.addEventListener("click", function(e) {
    if (e.target === modal) closeModal();
});


// =====================================
// TAMBAH DAN EDIT DATA SURAT
// =====================================

function getData(type) {
    return type === "masuk" ? suratMasuk : suratKeluar;
}

function setData(type, data) {
    if (type === "masuk") {
        suratMasuk = data;
    } else {
        suratKeluar = data;
    }
}

letterForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    const data = getData(currentType);
    const editId = document.getElementById("editId").value;

    const oldItem = editId
        ? data.find(item => item.id === editId)
        : null;

    const fileInput = document.getElementById("fileSurat");
    let fileData = oldItem?.file || null;

    // Membaca file jika ada file baru
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];

        if (file.size > 1024 * 1024) {
            alert("Ukuran file maksimal 1 MB.");
            return;
        }

        try {
            fileData = await readFile(file);
        } catch (error) {
            alert("File gagal dibaca.");
            return;
        }
    }

    const surat = {
        id: editId || Date.now().toString(),
        nomor: document.getElementById("nomor").value.trim(),
        person: document.getElementById("person").value.trim(),
        perihal: document.getElementById("perihal").value.trim(),
        tanggal: document.getElementById("tanggal").value,
        keterangan: document.getElementById("keterangan").value.trim(),
        file: fileData
    };

    if (editId) {
        const index = data.findIndex(item => item.id === editId);
        if (index !== -1) {
            data[index] = surat;
        }
    } else {
        data.push(surat);
    }

    setData(currentType, data);

    try {
        saveData();
    } catch (error) {
        alert("Penyimpanan gagal. Ruang penyimpanan browser mungkin penuh.");
        return;
    }

    closeModal();
    renderAll();

    alert(editId
        ? "Data surat berhasil diperbarui!"
        : "Data surat berhasil disimpan!");
});

function readFile(file) {
    return new Promise(function(resolve, reject) {
        const reader = new FileReader();

        reader.onload = function() {
            resolve({
                name: file.name,
                type: file.type,
                data: reader.result
            });
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}


// =====================================
// TAMPILKAN DATA SURAT
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

function formatDate(date) {
    if (!date) return "-";

    return new Date(date + "T00:00:00").toLocaleDateString(
        "id-ID",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
}

function renderTable(type, keyword = "") {
    const data = getData(type);

    const filtered = data.filter(function(item) {
        return (
            item.nomor.toLowerCase().includes(keyword.toLowerCase()) ||
            item.perihal.toLowerCase().includes(keyword.toLowerCase()) ||
            item.person.toLowerCase().includes(keyword.toLowerCase())
        );
    });

    const table = document.getElementById(
        type === "masuk" ? "masukTable" : "keluarTable"
    );

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty-row">
                    Belum ada data surat.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filtered.map(function(item, index) {
        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(item.nomor)}</td>
                <td>${escapeHTML(item.person)}</td>
                <td>${escapeHTML(item.perihal)}</td>
                <td>${formatDate(item.tanggal)}</td>
                <td>
                    <button class="action-btn"
                        onclick="editSurat('${type}','${item.id}')">
                        Edit
                    </button>

                    <button class="action-btn delete-btn"
                        onclick="hapusSurat('${type}','${item.id}')">
                        Hapus
                    </button>

                    ${item.file ? `
                    <button class="action-btn"
                        onclick="downloadFile('${type}','${item.id}')">
                        File
                    </button>` : ""}
                </td>
            </tr>
        `;
    }).join("");
}


// =====================================
// EDIT SURAT
// =====================================

function editSurat(type, id) {
    openModal(type, id);
}


// =====================================
// HAPUS SURAT
// =====================================

function hapusSurat(type, id) {
    const yakin = confirm(
        "Apakah kamu yakin ingin menghapus surat ini?"
    );

    if (!yakin) return;

    const data = getData(type).filter(function(item) {
        return item.id !== id;
    });

    setData(type, data);
    saveData();
    renderAll();

    alert("Data surat berhasil dihapus.");
}


// =====================================
// DOWNLOAD FILE SURAT
// =====================================

function downloadFile(type, id) {
    const item = getData(type).find(s => s.id === id);

    if (!item || !item.file) return;

    const link = document.createElement("a");

    link.href = item.file.data;
    link.download = item.file.name;

    link.click();
}


// =====================================
// DASHBOARD
// =====================================

function renderDashboard() {
    document.getElementById("totalMasuk").textContent =
        suratMasuk.length;

    document.getElementById("totalKeluar").textContent =
        suratKeluar.length;

    document.getElementById("totalSemua").textContent =
        suratMasuk.length + suratKeluar.length;

    const all = [
        ...suratMasuk.map(s => ({...s, jenis: "Masuk"})),
        ...suratKeluar.map(s => ({...s, jenis: "Keluar"}))
    ];

    all.sort(function(a, b) {
        return Number(b.id) - Number(a.id);
    });

    const recent = document.getElementById("recentTable");

    if (all.length === 0) {
        recent.innerHTML = `
            <tr>
                <td colspan="4" class="empty-row">
                    Belum ada aktivitas surat.
                </td>
            </tr>
        `;
        return;
    }

    recent.innerHTML = all.slice(0, 5).map(function(item) {
        return `
            <tr>
                <td>${escapeHTML(item.nomor)}</td>
                <td>${escapeHTML(item.perihal)}</td>
                <td><span class="type-tag">${item.jenis}</span></td>
                <td>${formatDate(item.tanggal)}</td>
            </tr>
        `;
    }).join("");
}


// =====================================
// PENCARIAN SURAT
// =====================================

document.getElementById("searchMasuk").addEventListener(
    "input", function() {
        renderTable("masuk", this.value);
    }
);

document.getElementById("searchKeluar").addEventListener(
    "input", function() {
        renderTable("keluar", this.value);
    }
);


// =====================================
// TAMPILKAN SEMUA DATA
// =====================================

function renderAll() {
    renderDashboard();
    renderTable("masuk");
    renderTable("keluar");
}


// =====================================
// LOGOUT
// =====================================

document.getElementById("logoutBtn").onclick = function() {
    const yakin = confirm("Apakah kamu ingin keluar dari aplikasi?");

    if (yakin) {
        mainApp.classList.add("hidden");
        loginPage.classList.remove("hidden");

        document.getElementById("loginForm").reset();
        document.getElementById("loginError").textContent = "";
    }
};

// Selesai - SIPAS Developed by Ibnu
