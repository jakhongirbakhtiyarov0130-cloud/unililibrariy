// -------------------------------------------------------------------------
//         KUTUBXONA BOT SKRIPTI (v8.6 - FAYL YUKLASH REJIMI)
// -------------------------------------------------------------------------

// --- SOZLAMALAR ---
var TOKEN = "TOKEN_BU_YERDA"; // <<< BOT TOKENINGIZ
var ADMIN_CHAT_ID = "Asosiy Admin Chat ID"; // <<< Asosiy Admin Chat ID
var ADMIN_PASSWORD = "superadmin"; // <<< ADMIN PAROLI
var ANALYTICS_URL = "ANALITIKA URL"; // <<< ANALITIKA URL

var SHEET_MAIN = "Kitoblar";
var SHEET_STATES = "States";
var SHEET_USERS = "Users";
var SHEET_FEEDBACK = "Murojaatlar";
var SHEET_ADMINS = "Admins";
// --- SOZLAMALAR ТУГАДИ ---

var TELEGRAM_API = "https://api.telegram.org/bot" + TOKEN;
var ss = SpreadsheetApp.getActiveSpreadsheet();
var mainSheet, statesSheet, usersSheet, feedbackSheet, adminsSheet; 
try {
  mainSheet = ss.getSheetByName(SHEET_MAIN);
  statesSheet = ss.getSheetByName(SHEET_STATES);
  usersSheet = ss.getSheetByName(SHEET_USERS);
  feedbackSheet = ss.getSheetByName(SHEET_FEEDBACK);
  adminsSheet = ss.getSheetByName(SHEET_ADMINS);
} catch (e) {
  Logger.log("Varaqlarni topishda xatolik: " + e);
}

var SCRIPT_PROPS = PropertiesService.getScriptProperties();

// --- ЖАНРЛАР РЎЙХАТИ ---
var GENRES = [
  "Darslik", 
  "O'quv qo'llanma", 
  "Monografiya", 
  "Xorijiy adabiyot", 
  "Badiiy adabiyot"
];
// -----------------------------------

// --- ASOSIY ROUTER FUNKSIЯ ---
function doPost(e) {
  try {
    var update = JSON.parse(e.postData.contents);
    if (update.inline_query) { handleInlineQuery(update.inline_query); } 
    else if (update.callback_query) { handleCallbackQuery(update.callback_query); } 
    else if (update.message) { handleMessage(update.message); }
  } catch (err) {
    Logger.log("doPost xatoligi: " + err + "\nData: " + (e ? e.postData.contents : 'No data'));
  }
}

// --- ANALITIKA WEB APP (v11.0 - TOZA OQ MINIMALIST DIZAYN) ---
function doGet() {
  var stats, statsJson;
  try {
    stats = getFullStatsData();
    statsJson = JSON.stringify(stats); 
  } catch (e) {
    Logger.log("doGet da statistika olish xatosi: " + e);
    return HtmlService.createHtmlOutput('<html><body><h1>Analitika Xatosi</h1><p>Ma\'lumotlarni Sheets\'dan olishda muammo yuz berdi. Xato: ' + escapeHtml(e.message) + '</p></body></html>').setTitle('Xato');
  }

  var htmlContent = '<!DOCTYPE html>'
    + '<html><head><base target="_top">'
    + '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">'
    + '<script type="text/javascript" src="https://www.gstatic.com/charts/loader.js"></script>'
    + '<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Bot Analitikasi</title>'
    + '<style>'
    + 'html, body { height: 100%; margin: 0; }'
    + 'body { font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background-color: #ffffff; color: #111827; line-height: 1.6; }'
    + 'h1, h2, h3, p { margin: 0; }'
    + '.dashboard { display: grid; grid-template-columns: 3fr 1fr; gap: 24px; max-width: 1400px; margin: 24px auto; padding: 0 24px; }'
    + '.main-content { display: flex; flex-direction: column; gap: 24px; }'
    + '.sidebar { display: flex; flex-direction: column; gap: 24px; position: sticky; top: 24px; align-self: start; }'
    + '.card { background: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.04); padding: 24px; }'
    + 'header { padding-bottom: 16px; border-bottom: 1px solid #e5e7eb; margin-bottom: 8px; }'
    + 'header h1 { color: #111827; font-weight: 700; font-size: 2em; margin-bottom: 4px; }'
    + 'header p { color: #6b7280; font-size: 1em; }'
    + '.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 20px; }'
    + '.stat-card { padding: 20px; border: none; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }'
    + '.stat-card h3 { margin-bottom: 12px; font-size: 0.875em; color: #6b7280; font-weight: 500; text-transform: uppercase; }'
    + '.stat-card p { font-size: 2.5em; font-weight: 700; color: #111827; line-height: 1.2; }' 
    + '.charts-section { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }'
    + '.chart-container h2 { font-size: 1.25em; font-weight: 600; color: #374151; border-bottom: 1px solid #f3f4f6; padding-bottom: 12px; margin-bottom: 16px; }'
    + '.chart { width: 100%; height: 300px; }'
    + '.print-button { display: inline-flex; align-items: center; justify-content: center; gap: 10px; width: 100%; padding: 12px 16px; background-color: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95em; transition: background-color 0.2s; } '
    + '.print-button:hover { background-color: #1d4ed8; }'
    + '.recent-books h2, .genre-table h2 { font-size: 1.25em; font-weight: 600; color: #374151; border-bottom: 1px solid #f3f4f6; padding-bottom: 12px; margin-bottom: 12px; }'
    + '#recent-books-list { list-style: none; padding: 0; margin: 0; }'
    + '#recent-books-list li { padding: 10px 4px; border-bottom: 1px solid #f3f4f6; font-size: 0.9em; font-weight: 500; display: flex; justify-content: space-between; align-items: center; }'
    + '#recent-books-list li:last-child { border-bottom: none; }'
    + '#recent-books-list span { color: #6b7280; font-size: 0.9em; font-weight: 400; margin-left: 8px; text-align: right; }'
    + 'table { width: 100%; border-collapse: collapse; margin-top: 12px; }'
    + 'th, td { border-bottom: 1px solid #f3f4f6; padding: 12px 4px; text-align: left; font-size: 0.9em; }'
    + 'th { font-weight: 600; color: #6b7280; font-size: 0.85em; text-transform: uppercase; }'
    + 'td { color: #374151; font-weight: 500; }'
    + 'tbody tr:last-child td { border-bottom: none; }'
    + 'tbody tr td:last-child { text-align: right; }'
    + 'tbody tr th:last-child { text-align: right; }'
    + 'tbody tr:hover { background-color: #f9fafb; }'
    + '@media (max-width: 1024px) { .dashboard { grid-template-columns: 1fr; } .charts-section { grid-template-columns: 1fr; } .sidebar { position: static; } }'
    + '@media (max-width: 640px) { .dashboard { padding: 0 16px; margin: 16px auto; } .stats-grid { grid-template-columns: 1fr 1fr; } .stat-card p { font-size: 2em; } }'
    + '@media print { body { background: #fff !important; color: #000 !important; font-family: "Times New Roman", Times, serif; } h1, h2, h3, p, li, td, th { color: #000 !important; text-shadow: none !important; } .dashboard { display: block; max-width: 100%; margin: 0; padding: 0; } .sidebar { display: block !important; position: static !important; } .main-content { display: block; gap: 0; } header, .print-button { display: none !important; } .card, .stat-card, .chart-container, .recent-books, .genre-table { box-shadow: none !important; border: 1px solid #ccc !important; page-break-inside: avoid; background: #fff !important; margin-bottom: 20px; } .stats-grid { grid-template-columns: repeat(3, 1fr) !important; } .charts-section { display: grid !important; grid-template-columns: 1fr 1fr !important; } }'
    + '</style></head>'
    + '<body><div class="dashboard">'
    + '<div class="main-content">'
    + '<header>'
    + '  <h1>📊 Kutubxona Bot Analitikasi</h1>'
    + '  <p>Bot faoliyati haqidagi barcha ma\'lumotlar real vaqt rejimida</p>'
    + '</header>'
    + '<section class="stats-grid">'
    + '  <div class="card stat-card"><h3>👥 Foydalanuvchilar</h3><p>' + stats.users + '</p></div>'
    + '  <div class="card stat-card"><h3>📚 Kitoblar</h3><p>' + stats.books + '</p></div>'
    + '  <div class="card stat-card"><h3>📥 Yuklamalar</h3><p>' + stats.totalDownloads + '</p></div>'
    + '  <div class="card stat-card"><h3>💾 Умумий Ҳажм</h3><p>' + formatBytes(stats.totalSize, 2) + '</p></div>' 
    + '  <div class="card stat-card"><h3>📩 Янги Murojaatlar</h3><p>' + stats.newFeedback + '</p></div>'
    + '</section>'
    + '<section class="charts-section">'
    + '  <div class="card chart-container"><h2>Janrlar Bo\'yicha Yuklamalar</h2><div id="chart_downloads_genre" class="chart"></div></div>'
    + '  <div class="card chart-container"><h2>Top 5 Yuklangan Kitoblar</h2><div id="chart_top5" class="chart"></div></div>'
    + '</section>'
    + '</div>' // .main-content tugadi
    + '<div class="sidebar">'
    + '<button onclick="window.print()" class="print-button"><span class="icon">🖨️</span> Chop etish</button>'
    + '<div class="card recent-books"><h2>🆕 Eng Yangi Kitoblar</h2><ul id="recent-books-list"></ul></div>'
    + '<div class="card genre-table"><h2>Janrlar Bo\'yicha Kitoblar</h2>'
    + '  <table><thead><tr><th>Janr</th><th>Kitoblar Soni</th></tr></thead><tbody>';
    var genreTableRows = '';
    Object.keys(stats.booksByGenreCount).sort().forEach(function(genre) {
        genreTableRows += '<tr><td>' + escapeHtml(genre) + '</td><td>' + stats.booksByGenreCount[genre] + ' ta</td></tr>';
    });
    if (!genreTableRows) {
        genreTableRows = '<tr><td colspan="2">Маълумот йўқ.</td></tr>';
    }
    genreTableRows += '<tr><td><b>Jami</b></td><td><b>' + stats.books + ' ta</b></td></tr>';
    htmlContent += genreTableRows + '</tbody></table></div>'
    + '</div>' // .sidebar tugadi
    + '</div>' // .dashboard tugadi
    + '<script>'
    + 'google.charts.load("current", {"packages":["corechart"]});' 
    + 'google.charts.setOnLoadCallback(drawCharts);'
    + 'const statsData = ' + statsJson + ';' 
    + 'function drawCharts() { drawDownloadsByGenreChart(); drawTop5Chart(); populateRecentBooks(); }' 
    + 'function drawDownloadsByGenreChart() {'
    + ' const dataArray = [["Janr", "Yuklamalar Soni"]]; let hasData = false;'
    + ' for (const genre in statsData.downloadsByGenre) { if (statsData.downloadsByGenre.hasOwnProperty(genre) && statsData.downloadsByGenre[genre] > 0) { dataArray.push([genre, statsData.downloadsByGenre[genre]]); hasData = true; } }'
    + ' if (!hasData) { document.getElementById("chart_downloads_genre").innerHTML = "<p style=\'text-align:center; padding-top: 50px; color: #9ca3af;\'>Yuklamalar boʻyicha maʼlumot yoʻq.</p>"; return; }'
    + ' const data = google.visualization.arrayToDataTable(dataArray);'
    + ' const options = { backgroundColor: "transparent", pieHole: 0.4, legend: { position: "bottom", textStyle: { color: "#374151", fontSize: 12, fontName: "Inter" } }, colors: ["#3b82f6", "#ef4444", "#22c55e", "#f97316", "#8b5cf6"], chartArea:{width:"90%", height:"75%"}, tooltip: { isHtml: true, textStyle: { color: "#111827", fontName: "Inter" } }, fontName: "Inter" };'
    + ' const chart = new google.visualization.PieChart(document.getElementById("chart_downloads_genre")); chart.draw(data, options);'
    + '}'
    + 'function drawTop5Chart() {'
    + ' const dataArray = [["Kitob", "Yuklamalar"]];'
    + ' statsData.topBooks.forEach(book => { let authorShort = book.author ? book.author.split(" ")[0] : "Noma\'lum"; dataArray.push([book.title + " (" + authorShort + ")", book.downloads]); });'
    + ' if (dataArray.length <= 1) { document.getElementById("chart_top5").innerHTML = "<p style=\'text-align:center; padding-top: 50px; color: #9ca3af;\'>Top kitoblar maʼlumoti yoʻq.</p>"; return; }'
    + ' const data = google.visualization.arrayToDataTable(dataArray);'
    + ' const options = { backgroundColor: "transparent", pieHole: 0.4, legend: { position: "bottom", textStyle: { color: "#374151", fontSize: 12, fontName: "Inter" } }, colors: ["#0e7490", "#c2410c", "#16a34a", "#ca8a04", "#6d28d9"], chartArea:{width:"90%", height:"75%"}, tooltip: { isHtml: true, textStyle: { color: "#111827", fontName: "Inter" } }, fontName: "Inter" };'
    + ' const chart = new google.visualization.PieChart(document.getElementById("chart_top5"));' 
    + ' chart.draw(data, options);'
    + '}'
    + 'function populateRecentBooks() {'
    + ' const listElement = document.getElementById("recent-books-list");'
    + ' if (statsData.recentBooks && statsData.recentBooks.length > 0) {'
    + '  let listHtml = ""; statsData.recentBooks.forEach(book => { listHtml += "<li>" + escapeHtml(book.title) + " <span>(" + escapeHtml(book.author) + ")</span></li>"; }); listElement.innerHTML = listHtml;'
    + ' } else { listElement.innerHTML = "<li>Yaqinda qoʻshilgan kitoblar yoʻq.</li>"; }'
    + '}'
    + 'function escapeHtml(unsafe) { if (!unsafe) return ""; return unsafe.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\'/g, "&#039;"); }'
    + '</script></body></html>';

  return HtmlService.createHtmlOutput(htmlContent)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .setSandboxMode(HtmlService.SandboxMode.IFRAME) 
    .setTitle('Bot Analitikasi');
}

// --- doGet YORDAMCHI FUNKSIYALARI ---
function formatBytes(bytes, decimals = 1) {
    if (!bytes || bytes === 0) return '0 B'; 
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    if (bytes < 1) return ''; 
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    if (i >= sizes.length) return parseFloat((bytes / Math.pow(k, sizes.length - 1)).toFixed(dm)) + ' ' + sizes[sizes.length - 1]; 
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function escapeHtml(unsafe) { 
  if (!unsafe) return ""; 
  return unsafe.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); 
}

/**
 * Google Drive havolasidan (URL) fayl ID'sini ajratib oladi.
 * @param {string} url - Google Drive havolasi.
 * @return {string|null} - Topilgan fayl ID'si yoki null.
 */
function getFileIdFromDriveUrl(url) {
  if (!url || typeof url !== 'string') return null;
  
  // Format: /file/d/FILE_ID/ (yoki /edit, /view)
  var match1 = url.match(/file\/d\/([-\w]{25,})/);
  if (match1 && match1[1]) return match1[1];

  // Format: uc?id=FILE_ID
  var match2 = url.match(/uc\?id=([-\w]{25,})/);
  if (match2 && match2[1]) return match2[1];

  // Format: open?id=FILE_ID
  var match3 = url.match(/open\?id=([-\w]{25,})/);
  if (match3 && match3[1]) return match3[1];
  
  Logger.log("getFileIdFromDriveUrl: Havoladan ID topilmadi: " + url);
  return null; 
}


function getFullStatsData() {
  try {
    var bookCount = mainSheet.getLastRow() - 1;
    var userSheetExists = ss.getSheetByName(SHEET_USERS);
    var userCount = userSheetExists ? userSheetExists.getLastRow() - 1 : 0; 
    var feedbackSheetExists = ss.getSheetByName(SHEET_FEEDBACK);
    var newFeedbackCount = feedbackSheetExists ? countNewFeedback() : 0;
    var downloads = 0;
    var totalSize = 0; // DIQQAT: Google Drive havolalari bilan bu endi har doim 0 bo'ladi
    var downloadsByGenre = {}; 
    var booksByGenreCount = {}; 
    var topBooks = [];
    var recentBooks = []; 

    if (bookCount > 0) {
      var data = mainSheet.getRange(2, 1, bookCount, 6).getValues(); 
      data.forEach(function(row) {
        if (!row || row.length < 6) return; 

        var genre = (row[2] && row[2].toString().trim()) ? row[2].toString().trim() : "Noma'lum"; 
        var count = parseInt(row[4]) || 0; 
        var size = parseInt(row[5]) || 0; // Bu endi har doim 0 bo'lishi kutiladi
        
        downloads += count;
        totalSize += size; // Natija 0 bo'ladi
        
        if (count > 0) { 
              downloadsByGenre[genre] = (downloadsByGenre[genre] || 0) + count; 
        }
        booksByGenreCount[genre] = (booksByGenreCount[genre] || 0) + 1;
      });
      
      var dataWithRows = data.map(function(row, index) { 
          return { 
            title: row[0] || "Noma'lum", 
            author: row[1] || "Noma'lum", 
            downloads: parseInt(row[4]) || 0,
              originalIndex: index 
        };
      });
      
      dataWithRows.sort(function(a, b) { return b.downloads - a.downloads; });
      topBooks = dataWithRows.filter(book => book.downloads > 0).slice(0, 5); 
      
      var startRowRecent = Math.max(2, mainSheet.getLastRow() - 4);
    var numRowsRecent = Math.min(5, bookCount, mainSheet.getLastRow() - startRowRecent + 1); 
    if (numRowsRecent > 0) {
        var recentData = mainSheet.getRange(startRowRecent, 1, numRowsRecent, 2).getValues();
        recentBooks = recentData.map(row => ({ title: row[0] || "Noma'lum", author: row[1] || "Noma'lum" })).reverse();
    } else {
        recentBooks = []; 
    }
    }
    return {
      users: userCount,
    books: bookCount,
    totalDownloads: downloads,
    totalSize: totalSize, // Natija 0 bo'ladi
    newFeedback: newFeedbackCount,
    downloadsByGenre: downloadsByGenre, 
    booksByGenreCount: booksByGenreCount, 
    topBooks: topBooks,
    recentBooks: recentBooks 
    };
  } catch (e) {
    Logger.log("Statistika xatosi (getFullStatsData): " + e); 
    return { users: 0, books: 0, totalDownloads: 0, totalSize: 0, newFeedback: 0, downloadsByGenre: {}, booksByGenreCount: {}, topBooks: [], recentBooks: [] };
  }
}
// --- WEB APP TUGADI ---


// --- ADMINNI TEKSHIRISH FUNKSIYALARI ---
function checkIsAdmin(chatId) {
  try {
    if (!adminsSheet) {
      Logger.log("checkIsAdmin: 'Admins' varag'i topilmadi.");
      return false; 
    }
    
    var data = adminsSheet.getDataRange().getValues();
    var strChatId = String(chatId);

    for (var i = 1; i < data.length; i++) {
      if (data[i][0] == strChatId) {
        var status = data[i][1] ? String(data[i][1]).trim() : "";
        if (status === "-") {
          return false; // Bloklangan
        }
        return true; // Aktiv admin
      }
    }
  } catch (e) {
    Logger.log("checkIsAdmin xatoligi: " + e);
  }
  return false; // Ro'yxatda yo'q
}

function attemptAdminLogin(chatId, firstName) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  
  try {
    if (!adminsSheet) {
      Logger.log("attemptAdminLogin: 'Admins' varag'i topilmadi!");
      sendMessage(chatId, "Xatolik: Adminlarni ro'yxatga olish varag'i topilmadi.");
      return false;
    }
    
    var data = adminsSheet.getDataRange().getValues();
    var strChatId = String(chatId);
    var row = -1;

    for (var i = 1; i < data.length; i++) {
      if (data[i][0] == strChatId) {
        row = i + 1; 
        break;
      }
    }

    if (row > -1) {
      var status = adminsSheet.getRange(row, 2).getValue();
      if (String(status).trim() === "-") {
        sendMessage(chatId, "🚫 Siz admin panelga kirishdan bloklangansiz.");
        return false;
      }
      adminsSheet.getRange(row, 3, 1, 2).setValues([[firstName, new Date()]]);
      return true;
    } else {
      adminsSheet.appendRow([strChatId, "active", firstName, new Date()]);
      return true;
    }
  } catch (e) {
    Logger.log("attemptAdminLogin xatosi: " + e);
    sendMessage(chatId, "Admin login-da xatolik yuz berdi.");
    return false;
  } finally {
    lock.releaseLock();
  }
}
// --- ADMIN FUNKSIYALARI TUGADI ---


// --- ASOSIY XABARLARNI QAYTA ISHLASH ---
function handleMessage(message) {
  try { 
    var chatId = message.chat.id;
    var text = message.text;
    var doc = message.document;
    var firstName = message.from.first_name;
    var isAdmin = checkIsAdmin(chatId);
    
    registerUser(chatId, firstName);
    
    var stateRecord = getState(chatId);
    var currentState = stateRecord ? stateRecord.state : null;

    if (text && text.trim() === ADMIN_PASSWORD) {
      var loginSuccess = attemptAdminLogin(chatId, firstName);
      if (loginSuccess) {
        clearState(chatId);
        sendAdminMenu(chatId, "✅ Parol to'g'ri. Admin panelga xush kelibsiz!");
      }
      return;
    }

    // Fayllarni qabul qilish o'chirilgani sababli, bu xabarni beramiz
    if (doc) {
      if (isAdmin) {
        sendMessage(chatId, "❌ Fayl qabul qilinmadi. Kitoblar endi to'g'ridan-to'g'ri Google Sheet orqali qo'shiladi.");
      } else {
        sendMessage(chatId, "Fayl yuborish ruxsat etilmagan.");
      }
      return;
    }

    if (text) {
      // Bosh menyu tugmalari
      switch (text) {
        case "/start": case "Orqaga ↩️": 
          clearState(chatId); 
          sendMainMenu(chatId, isAdmin, firstName); 
          return;
        case "Qidirish 🔎": 
          setState(chatId, "awaiting_search"); 
          sendBackMenu(chatId, "Qidiruv uchun kitob nomi yoki muallifini kiriting:\n\nChiqish uchun 'Orqaga ↩️' tugmasini bosing."); 
          return;
        case "Janrlar 📚": clearState(chatId); sendGenreBrowseKeyboard(chatId); return; 
        case "Yangilar 🆕": clearState(chatId); showNewest(chatId); return;
        case "Top 5 🏆": clearState(chatId); showTop5(chatId); return; 
        case "Murojaat ✍️":
          if (SCRIPT_PROPS.getProperty("FEEDBACK_ENABLED") === "false") {
            sendMessage(chatId, "Murojaat yuborish tizimi hozircha vaqtincha o'chirilgan.");
            return;
          }
          setState(chatId, "awaiting_feedback");
          sendBackMenu(chatId, "Xabaringizni yozing. Murojaatingiz adminga yuboriladi.");
          return;
        case "Bot haqida ℹ️":
          clearState(chatId);
          var aboutText = "Assalomu alaykum, aziz kitobxon!\n\nBu bot kitob mutolaasini osonlashtirish uchun ishlab chiqilgan.\n\n<i>Hozirda bot test rejimida.</i>\n\n<b>Loyiha asoschisi:</b>\nBaxtiyarov Jaxongir Baxodir o'g'li\n\n<b>Takliflar uchun:</b> @JaxongirBaxtiyarov";
          sendMessage(chatId, aboutText);
          return;
        case "Admin Panel 👑":
          if (isAdmin) {
            clearState(chatId);
            sendAdminMenu(chatId);
          } else {
            sendMessage(chatId, "Admin panelga kirish uchun to'g'ridan-to'g'ri chatga parolni kiriting.");
          }
          return;
        
        // --- "Kitob qo'shish ➕" TUGMASI OLIB TASHLANDI ---
        
        case "Kitobni o'chirish 🗑️": if (isAdmin) { setState(chatId, "awaiting_delete_search"); sendBackMenu(chatId, "O'chirmoqchi bo'lgan kitob nomini kiriting:"); } return;
        case "Statistika 📈": if (isAdmin) { clearState(chatId); getBotStats(chatId); } return;
        case "Murojaatlar 📥": if (isAdmin) { clearState(chatId); showNextFeedback(chatId, null); } return;
        case "Murojaatni 🔄": if (isAdmin) { clearState(chatId); sendFeedbackToggleMenu(chatId, null); } return;
        case "Ommaviy xabar 📣": if (isAdmin) { setState(chatId, "awaiting_broadcast_message"); sendBackMenu(chatId, "Barcha foydalanuvchilarga yuboriladigan xabarni kiriting:"); } return;
      }

      // Holatlarni tekshirish
      switch (currentState) {
        case "awaiting_search": 
          try {
            performSearch(chatId, text); 
            sendMessage(chatId, "Yana qidirishingiz mumkin. Chiqish uchun 'Orqaga ↩️' tugmasini bosing.");
          } catch (e) {
            Logger.log("awaiting_search хатоси: " + e);
            sendMessage(chatId, "❌ Қидирувда хатолик юз берди: " + e.message);
          }
          return;

        // --- "awaiting_book_details" HOLATI OLIB TASHLANDI ---

        case "awaiting_feedback": 
          saveFeedback(chatId, text, firstName); 
          clearState(chatId); 
          sendMessage(chatId, "✅ Xabaringiz qabul qilindi. Rahmat!"); 
          sendMainMenu(chatId, isAdmin, firstName); 
          return;
        case "awaiting_delete_search": if (isAdmin) performDeleteSearch(chatId, text); return;
        case "awaiting_broadcast_message":
          if (isAdmin) {
            SCRIPT_PROPS.setProperty("broadcast_message", text);
            sendInlineKeyboard(chatId, "Quyidagi xabarni yuborishga ishonchingiz komilmi?\n\n" + text, [[{ text: "✅ HA", callback_data: "broadcast_confirm" }, { text: "❌ YO'Q", callback_data: "broadcast_cancel" }]]);
          }
          return;
        case "awaiting_reply_text":
          if (isAdmin) {
            var userChatId = stateRecord.data1;
            var msgId = stateRecord.data2;
            sendReplyToUser(chatId, userChatId, msgId, text);
          }
          return;
      }
      
      sendMessage(chatId, "Iltimos, menyu tugmalaridan foydalaning.");
      sendMainMenu(chatId, isAdmin, firstName);
    }
  } catch (e) {
      Logger.log("handleMessage xatoligi: " + e + "\nMessage: " + JSON.stringify(message));
      if (message && message.chat && message.chat.id) {
          sendMessage(message.chat.id, "❌ Botda kutilmagan xatolik yuz berdi.\n\n<b>Хато:</b> " + e.message);
      }
  }
}


function handleCallbackQuery(callbackQuery) {
  var data = callbackQuery.data;
  var chatId = callbackQuery.message.chat.id;
  var messageId = callbackQuery.message.message_id;
  var isAdmin = checkIsAdmin(chatId);
  var stateRecord = getState(chatId);

  try {
    // --- 'setgenre_' VA 'admin_add_another' QISMLARI OLIB TASHLANDI ---

    // --- O'CHIRISH LOGIKASI (ROW BO'YICHA) ---
    if (data.startsWith("deletebook_") && isAdmin) {
      _confirmDelete(chatId, messageId, data.substring("deletebook_".length)); // Bu endi 'row' raqami
      clearState(chatId);
    } else if (data.startsWith("confirm_delete_") && isAdmin) {
      _executeDelete(chatId, messageId, data.substring("confirm_delete_".length)); // Bu ham 'row' raqami
    // --- O'zgarish tugadi ---

    } else if (data === "broadcast_confirm" && isAdmin) {
      editMessageText(chatId, messageId, "Xabar yuborish boshlandi. Qo'lda ishga tushiring.");
      sendMessage(chatId, "MUHIM: Ommaviy xabarni yuborish uchun `_RUN_BROADCAST` funksiyasini qo'lda ishga tushiring.");
      clearState(chatId);
      answerCallbackQuery(callbackQuery.id);
    } else if ((data === "cancel_delete" || data === "broadcast_cancel") && isAdmin) {
      editMessageText(chatId, messageId, "Amal bekor qilindi.");
      clearState(chatId);
      answerCallbackQuery(callbackQuery.id);
    } else if (data.startsWith("reply_to_") && isAdmin) {
      var parts = data.split('_');
      setState(chatId, "awaiting_reply_text", parts[3], parts[2]); // data1=userChatId, data2=msgId
      sendBackMenu(chatId, "Foydalanuvchi " + parts[3] + " ga javobingizni yozing:");
      answerCallbackQuery(callbackQuery.id);
    } else if (data === "next_feedback" && isAdmin) {
      showNextFeedback(chatId, messageId);
      answerCallbackQuery(callbackQuery.id); 
    } else if (data === "toggle_feedback_on" && isAdmin) {
      SCRIPT_PROPS.setProperty("FEEDBACK_ENABLED", "true");
      sendFeedbackToggleMenu(chatId, messageId);
      answerCallbackQuery(callbackQuery.id, "Murojaat tizimi Yoqildi ✅");
    } else if (data === "toggle_feedback_off" && isAdmin) {
      SCRIPT_PROPS.setProperty("FEEDBACK_ENABLED", "false");
      sendFeedbackToggleMenu(chatId, messageId);
      answerCallbackQuery(callbackQuery.id, "Murojaat tizimi O'chirildi 🚫");
    
    } else if (data.startsWith("browsegenre_")) {
      var parts = data.split('_');
      var genre = parts[1];
      var page = parts.length > 2 ? parseInt(parts[2]) : 1; 
      sendGenrePage(chatId, genre, page, messageId); 
      answerCallbackQuery(callbackQuery.id); 
    
    } else if (data.startsWith("prevpage_") || data.startsWith("nextpage_")) {
      var parts = data.split('_');
      var genre = parts[1];
      var newPage = parseInt(parts[2]);
      sendGenrePage(chatId, genre, newPage, messageId);
      answerCallbackQuery(callbackQuery.id);

    // --- Kitob o'rniga fayl yuborish ---
    } else if (data.startsWith("getbook_")) {
      sendBookByRow(chatId, parseInt(data.split('_')[1])); // Bu 'row' raqami
      answerCallbackQuery(callbackQuery.id, "Fayl yuborilmoqda..."); // Javob "Havola" dan "Fayl" ga o'zgartirildi

    } else if (data === "noop") {
      answerCallbackQuery(callbackQuery.id); 

    } else {
      answerCallbackQuery(callbackQuery.id, "Bu tugma eskirgan.", true);
    }
  } catch (e) {
    Logger.log("CallbackQuery xatoligi: " + e);
    answerCallbackQuery(callbackQuery.id, "Xatolik yuz berdi.", true);
  }
}
// --- XABARLARNI QAYTA ISHLASH TUGADI ---


// --- KITOB QO'SHISH FUNKSIYALARI OLIB TASHLANDI ---
// (processNewBookText, saveBook, _checkDuplicateBook funksiyalari o'chirildi)


// --- KITOB O'CHIRISH FUNKSIYALARI ---
/**
 * O'ZGARTIRILDI: Endi 'fileId' o'rniga 'book.row' (qator raqami) bo'yicha o'chirish tugmasini yaratadi.
 */
function performDeleteSearch(chatId, query) {
  try {
    var results = findBooksInSheet(query);
    if (results.length > 0) {
      var keyboard = results
        .filter(book => book.url) // fileId o'rniga url
        .map(book => [{ text: `🗑️ ${book.title} (${book.author})`, callback_data: "deletebook_" + book.row }]); // fileId o'rniga 'book.row'
      if (keyboard.length === 0) {
        sendMessage(chatId, "Kitoblar topildi, ammo ularda texnik xatolik (havola) mavjud.");
        return;
      }
      sendInlineKeyboard(chatId, "Qaysi kitobni o'chirmoqchisiz?", keyboard);
    } else {
      sendMessage(chatId, "Afsuski, '" + query + "' bo'yicha kitob topilmadi.");
    }
  } catch(e) {
    Logger.log("performDeleteSearch xatosi: " + e);
    sendMessage(chatId, "❌ O'chirish uchun qidiruvda xatolik yuz berdi.");
  }
}

/**
 * O'ZGARTIRILDI: Endi 'fileId' o'rniga 'row' (qator raqami) bilan ishlaydi.
 */
function _confirmDelete(chatId, messageId, row) { 
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!row) {
      editMessageText(chatId, messageId, "Xatolik: Bu kitob topilmadi (qator raqami xato).");
      return;
    }
    var title = mainSheet.getRange(row, 1).getValue();
    var author = mainSheet.getRange(row, 2).getValue();
    var text = `Ishonchingiz komilmi? Quyidagi kitob bazadan o'chiriladi:\n\n📚 ${title}\n👤 ${author}`;
    var keyboard = [[{ text: "✅ HA", callback_data: "confirm_delete_" + row }, { text: "❌ YO'Q", callback_data: "cancel_delete" }]];
    editMessageText(chatId, messageId, text, keyboard);
  } catch(e){
    Logger.log("_confirmDelete xatosi: " + e);
    editMessageText(chatId, messageId, "Xatolik yuz berdi.");
  } finally {
    lock.releaseLock();
  }
}

/**
 * O'ZGARTIRILDI: Endi 'fileId' o'rniga 'row' (qator raqami) bo'yicha o'chiradi.
 */
function _executeDelete(chatId, messageId, row) { 
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!row) {
      editMessageText(chatId, messageId, "Xatolik: Kitob allaqachon o'chirilgan (qator raqami xato).");
      return;
    }
    var title = mainSheet.getRange(row, 1).getValue();
    mainSheet.deleteRow(parseInt(row)); // Qator raqami bo'yicha o'chirish
    editMessageText(chatId, messageId, "✅ Kitob o'chirildi: " + title);
  } catch(e) {
     Logger.log("_executeDelete xatosi: " + e);
     editMessageText(chatId, messageId, "Xatolik yuz berdi.");
  } finally {
    lock.releaseLock();
  }
}
// --- KITOB O'CHIRISH FUNKSIYALARI TUGADI ---


// --- QIDIRUV VA KO'RSATISH FUNKSIYALARI (YANGILANGAN) ---

function getBotStats(chatId) {
  try {
    var stats = getFullStatsData();
    var genreStatsText = "";
    var sortedGenres = Object.keys(stats.booksByGenreCount).sort();
    
    sortedGenres.forEach(genre => genreStatsText += `  - ${genre}: ${stats.booksByGenreCount[genre]} ta\n`);
    
    if (genreStatsText) {
      genreStatsText += `\n  <b>Jami: ${stats.books} ta</b>`;
    }
    
    var text = `📊 Bot Statistikasi:\n\n👥 Jami foydalanuvchilar: ${stats.users} ta\n📚 Jami kitoblar: ${stats.books} ta\n📥 Jami yuklashlar: ${stats.totalDownloads} marta\n💾 Умумий ҳажм: ${formatBytes(stats.totalSize, 2)}\n📩 Yangi murojaatlar: ${stats.newFeedback} ta\n\n--- Janrlar Bo'yicha Kitoblar Sonı ---\n${genreStatsText || 'Ma\'lumot yo\'q.'}`;
    sendMessage(chatId, text);
  } catch(e) {
      Logger.log("getBotStats xatosi: " + e);
      sendMessage(chatId, "Statistika olishda xatolik yuz berdi.");
  }
}

function performSearch(chatId, query) {
  try {
   var results = findBooksInSheet(query); 
   if (results.length > 0) {
     sendBookListKeyboard(chatId, results, `'${query}' bo'yicha topilgan kitoblar:`);
   } else {
     sendMessage(chatId, `Afsuski, '${query}' bo'yicha kitob topilmadi.`);
   }
  } catch (e) {
      Logger.log("performSearch xatoligi: " + e);
      sendMessage(chatId, "❌ Қидирувда кутилмаган хатолик юз берди: " + e.message);
  }
}

/**
 * O'ZGARTIRILDI: Endi 'sendDocument' orqali faylning o'zini yuboradi (URL o'rniga).
 * Google Drive'dan fileId olib, 'sendDocument' funksiyasiga uzatadi.
* BU FUNKSIYA TO'LIQ ALMASHTIRILDI (Yangi)
 */
function sendBookByRow(chatId, row) {
  try {
    var range = mainSheet.getRange(row, 1, 1, 6); // 6 ustunni olamiz
    var data = range.getValues()[0];
    var title = data[0] || "Noma'lum"; 
    var author = data[1] || "Noma'lum";
    var url = data[3]; // 4-ustun (D) - URL
    var count = (parseInt(data[4]) || 0) + 1; // 5-ustun (E) - yuklashlar soni
    
    // URL borligini va to'g'ri formatdaligini tekshiramiz
    if (url && url.startsWith("http")) {
      
      // --- YANGI LOGIKA: URL'dan File ID ni olish ---
      var fileId = getFileIdFromDriveUrl(url); 
      
      if (fileId) {
        // ID topildi, faylni 'sendDocument' orqali yuboramiz
        mainSheet.getRange(row, 5).setValue(count); // Yuklashlar sonini yangilaymiz
        var caption = `📚 ${title}\n👤 ${author}`;
        
        // Eski sendInlineKeyboard o'rniga sendDocument chaqiriladi
        sendDocument(chatId, fileId, caption); 
        
      } else {
        // Agar ID topilmasa (masalan, bu Google Drive havolasi bo'lmasa)
        Logger.log("sendBookByRow: Havoladan Google Drive ID topilmadi: " + url);
        sendMessage(chatId, "Xatolik: Ushbu kitob havolasi Google Drive fayli emas. Faylni to'g'ridan-to'g'ri yuborib bo'lmadi.\n\nHavola: " + url);
      }
      // --- YANGI LOGIKA TUGADI ---

    } else {
      sendMessage(chatId, "Xatolik: Ushbu kitob uchun havola (link) topilmadi yoki noto'g'ri formatda.");
    }
  } catch (e) {
    sendMessage(chatId, "Xatolik: Kitobni olishda muammo yuz berdi. (sendBookByRow)");
    Logger.log("sendBookByRow xatosi: " + e);
  }
}


function showTop5(chatId) {
  var lastRow = mainSheet.getLastRow();
  if (lastRow < 2) { sendMessage(chatId, "Bazaga hali kitoblar qo'shilmagan."); return; }
  
  try {
    var data = mainSheet.getRange(2, 1, lastRow - 1, 6).getValues(); 
    var dataWithRows = data.map((row, index) => ({ 
      title: row[0] || "Noma'lum", 
      author: row[1] || "Noma'lum", 
      downloads: parseInt(row[4]) || 0, 
      size: row[5], 
      row: index + 2 
    }));
    dataWithRows.sort((a, b) => b.downloads - a.downloads);
    var top5 = dataWithRows.slice(0, 5); 
    
    if (top5.length === 0 || top5.every(book => book.downloads === 0)) { sendMessage(chatId, "Hali kitoblar yuklab olinmagan."); return; }
    // 'size' endi 0 bo'lgani uchun, u 'formatBytes' da ko'rinmaydi
    var results = top5.map(book => ({ row: book.row, title: book.title, author: book.author, size: book.size })); 
    sendBookListKeyboard(chatId, results, "🏆 Eng ko'p yuklangan 5 kitob:"); 
  } catch (e) {
      Logger.log("showTop5 xatosi: " + e);
      sendMessage(chatId, "Top 5 ni ko'rsatishda xatolik.");
  }
}

function showNewest(chatId) {
  var lastRow = mainSheet.getLastRow();
  if (lastRow < 2) { sendMessage(chatId, "Bazaga hali kitoblar qo'shilmagan."); return; }

  try {
    var startRow = Math.max(2, lastRow - 9); 
    var numRows = Math.min(10, lastRow - startRow + 1); 
    if (numRows <= 0) { sendMessage(chatId, "Yangi kitoblar yo'q."); return;}
    var data = mainSheet.getRange(startRow, 1, numRows, 6).getValues(); // <-- XATO SHU YERDA EDI (s olib tashlandi)
    var results = data.map((row, index) => ({ 
      row: startRow + index, 
      title: row[0] || "Noma'lum", 
      author: row[1] || "Noma'lum",
      size: row[5] // Bu 0 bo'ladi
    })).reverse();
    sendBookListKeyboard(chatId, results, "🆕 So'nggi qo'shilgan kitoblar:");
  } catch (e) {
      Logger.log("showNewest xatosi: " + e);
      sendMessage(chatId, "Yangi kitoblarni ko'rsatishda xatolik.");
  }
}
// --- QIDIRUV FUNKSIYALARI TUGADI ---


// --- MUROJAAT FUNKSIYALARI ---
function saveFeedback(chatId, text, firstName) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!feedbackSheet) { 
        Logger.log("Murojaatlar varag'i topilmadi!");
        sendMessage(chatId, "Texnik xatolik: Murojaatni saqlab bo'lmadi.");
        return;
    }
    feedbackSheet.appendRow([new Date().getTime(), chatId, firstName || "Noma'lum", text, new Date(), "Yangi"]);
    sendMessage(ADMIN_CHAT_ID, "📩 Yangi murojaat keldi.");
  } catch (e) {
    Logger.log("saveFeedback xatosi: " + e);
    sendMessage(chatId, "Murojaatni saqlashda xatolik yuz berdi.");
  } finally {
    lock.releaseLock();
  }
}

function showNextFeedback(chatId, messageId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!feedbackSheet) { 
        sendMessage(chatId, "Xatolik: Murojaatlar varag'i topilmadi.");
        return;
    }
    var data = feedbackSheet.getDataRange().getValues();
    var firstNewFeedback = null;
    var feedbackRowIndex = -1;
    for (var i = 1; i < data.length; i++) {
      if (data[i][5] === "Yangi") {
        firstNewFeedback = { msgId: data[i][0], userChatId: data[i][1], firstName: data[i][2], message: data[i][3], date: data[i][4] };
        feedbackRowIndex = i + 1; 
        break;
      }
    }

    var text, keyboard;
    if (firstNewFeedback) {
      text = `📩 Yangi murojaat\n\nKimdan: ${firstNewFeedback.firstName} (ID: ${firstNewFeedback.userChatId})\nVaqti: ${new Date(firstNewFeedback.date).toLocaleString()}\n\nXabar: ${firstNewFeedback.message}`;
      keyboard = [[{ text: "Javob yozish ↩️", callback_data: `reply_to_${firstNewFeedback.msgId}_${firstNewFeedback.userChatId}` }, { text: "Keyingisi ➡️", callback_data: "next_feedback" }]];
    } else {
      text = "Yangi murojaatlar topilmadi.";
      keyboard = [];
    }

    if (messageId) editMessageText(chatId, messageId, text, keyboard);
    else sendInlineKeyboard(chatId, text, keyboard);
  } catch(e){
      Logger.log("showNextFeedback xatosi: " + e);
      if (messageId) editMessageText(chatId, messageId, "Murojaatlarni ko'rsatishda xatolik.");
      else sendMessage(chatId, "Murojaatlarni ko'rsatishda xatolik.");
  } finally {
    lock.releaseLock();
  }
}

function sendReplyToUser(adminChatId, userChatId, msgId, replyText) {
  try {
    sendMessage(userChatId, `Administrator javobi:\n\n${replyText}`);
    sendMessage(adminChatId, "✅ Javob yuborildi.");
    markFeedbackAsAnswered(msgId);
    clearState(adminChatId);
    showNextFeedback(adminChatId, null); // Show next after replying
  } catch(e) {
      Logger.log("sendReplyToUser xatosi: " + e);
      sendMessage(adminChatId, "Javob yuborishda xatolik.");
  }
}

function markFeedbackAsAnswered(msgId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!feedbackSheet) return;
    var data = feedbackSheet.getRange("A:F").getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] && data[i][0].toString() === msgId.toString()) { 
        feedbackSheet.getRange(i + 1, 6).setValue("Javob berildi");
        break;
      }
    }
  } catch (e) {
      Logger.log("markFeedbackAsAnswered xatosi: " + e);
  } finally {
    lock.releaseLock();
  }
}

function countNewFeedback() {
  try {
    if(!feedbackSheet) return 0;
    var range = feedbackSheet.getRange("F2:F"); 
    var data = range.getValues();
    return data.filter(row => row[0] === "Yangi").length;
  } catch (e) {
    Logger.log("countNewFeedback xatosi: " + e);
    return 0;
  }
}
// --- MUROJAAT FUNKSIYALARI TUGADI ---


// --- FOYDALANUVCHI VA HOLAT (STATE) YORDAMCHI FUNKSIYALARI ---
function registerUser(chatId, firstName) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!usersSheet) {
      Logger.log("Users varag'i topilmadi!");
      return;
    }
    var data = usersSheet.getRange("A:A").getValues();
    var found = data.some(row => row[0] == chatId);
    if (!found) usersSheet.appendRow([chatId, firstName || "Noma'lum", new Date()]);
  } catch(e){
    Logger.log("registerUser xatosi: " + e);
  } finally {
    lock.releaseLock();
  }
}

function getAllUserIds() {
  try {
    if(!usersSheet) return [];
    var lastRow = usersSheet.getLastRow();
    if (lastRow < 2) return [];
    return usersSheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  } catch(e) {
      Logger.log("getAllUserIds xatosi: " + e);
      return [];
  }
}

function getState(chatId) {
  try {
    if(!statesSheet) return null;
    var data = statesSheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] == chatId) return { row: i + 1, chatId: data[i][0], state: data[i][1], data1: data[i][2], data2: data[i][3], data3: data[i][4], data4: data[i][5] }; 
    }
  } catch(e) {
    Logger.log("getState xatosi: " + e);
  }
  return null;
}

function setState(chatId, state, d1, d2, d3, d4) { 
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!statesSheet) {
        Logger.log("States varag'i topilmadi!");
        return;
    }
    var stateRecord = getState(chatId);
    var data = [chatId, state || null, d1 || null, d2 || null, d3 || null, d4 || null]; 
    if (stateRecord) statesSheet.getRange(stateRecord.row, 1, 1, 6).setValues([data]); 
    else statesSheet.appendRow(data);
  } catch(e) {
      Logger.log("setState xatosi: " + e);
  } finally {
    lock.releaseLock();
  }
}

function clearState(chatId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if(!statesSheet) return;
    var stateRecord = getState(chatId);
    if (stateRecord) statesSheet.deleteRow(stateRecord.row);
  } catch(e) {
      Logger.log("clearState xatosi: " + e);
  } finally {
    lock.releaseLock();
  }
}
// --- YORDAMCHI FUNKSIYALAR TUGADI ---


// --- MA'LUMOTLAR BAZASI (SHEET) BILAN ISHLASH FUNKSIYALARI (YANGILANGAN) ---

/**
 * O'ZGARTIRILDI: Endi 'fileId' (D ustuni) o'rniga 'url' qaytaradi.
 */
function findBooksInSheet(query) {
  query = query ? query.toLowerCase().trim() : ""; 
  if (query.length < 2) return [];
  
  var lastRow;
  try {
    if (!mainSheet) throw new Error("Kitoblar varag'i (mainSheet) topilmadi.");
    lastRow = mainSheet.getLastRow();
  } catch (e) {
      Logger.log("Varaqdan oxirgi qatorni olishda xato: " + e);
      return []; 
  }

  if (lastRow < 2) return [];

  try {
    var data = mainSheet.getRange(2, 1, lastRow - 1, 6).getValues(); 
    var results = [];
    
    for (var i = 0; i < data.length; i++) {
        var row = data[i];
        // URL (row[3]) borligini tekshiramiz
        if (!row || row.length < 6 || !row[0] || !row[1] || !row[3]) {
            continue; 
        }

        var title = row[0];
        var author = row[1];
        var url = row[3]; // fileId o'rniga url
        var size = row[5]; // Bu 0 bo'ladi

        if (typeof title === 'string' && typeof author === 'string') {
            var titleLower = title.toLowerCase();
            var authorLower = author.toLowerCase();

            if (titleLower.includes(query) || authorLower.includes(query)) {
                results.push({ 
                    row: i + 2, 
                    title: title, 
                    author: author, 
                    url: url, // fileId o'rniga url
                    size: size 
                });
                if (results.length >= 20) break; 
            }
        } 
    }
    return results;

  } catch (e) {
    Logger.log("findBooksInSheet ички хатоси: " + e + "\nQuery: " + query); 
    throw new Error("Китобларни қидиришда ички хатолик юз берди."); 
  }
}


function findBooksByGenre(genre) {
  var lastRow = mainSheet.getLastRow();
  if (lastRow < 2) return [];
  try {
    var data = mainSheet.getRange(2, 1, lastRow - 1, 6).getValues(); 
    return data.map((row, i) => ({ 
        row: i + 2, 
        title: row[0], 
        author: row[1], 
        genre: row[2],
        size: row[5] 
     }))
    .filter(book => book.genre === genre);
  } catch (e) {
    Logger.log("findBooksByGenre xatosi: " + e);
    return [];
  }
}
// --- BAZA FUNKSIYALARI TUGADI ---


// --- INLINE QIDIRUV (YANGILANGAN) ---
/**
 * O'ZGARTIRILDI: Endi 'document' o'rniga 'article' (URL tugmasi bilan) yuboradi.
 * DIQQAT: Inline rejimda faylning o'zini yuborishning iloji yo'q, faqat havola yuborish mumkin.
 */
function handleInlineQuery(inlineQuery) {
  var queryId = inlineQuery.id;
  var query = inlineQuery.query.trim().toLowerCase();
  var results = []; 
  
  try {
    if (query.length < 2) {
      results.push({ 
        type: "article", 
        id: "1", 
        title: "Qidirish uchun kamida 2 ta harf kiriting...", 
        input_message_content: { message_text: "Qidiruv uchun kamida 2 ta belgi kiriting." } 
      });
    
    } else {
      var lastRow = mainSheet.getLastRow();
      if (lastRow >= 2) {
        var data = mainSheet.getRange(2, 1, lastRow - 1, 6).getValues(); 
        
        results = data
          .map((row, i) => ({ // Avval ma'lumotlarni qulay formatga o'tkazamiz
            title: row[0],
            author: row[1],
            genre: row[2],
            url: row[3], // fileId o'rniga url
            id: String(Date.now() + i) // Har bir natija uchun unikal ID
          }))
          .filter(book => 
            book.title && typeof book.title === 'string' &&
            book.author && typeof book.author === 'string' &&
            book.url && book.url.startsWith("http") && // Eng asosiysi, URL mavjud va to'g'ri bo'lishi shart
            (book.title.toLowerCase().includes(query) || book.author.toLowerCase().includes(query))
          )
          .map(book => ({ // Natijalarni Telegram formatiga o'tkazamiz
            type: "article", // 'document' o'rniga 'article'
            id: book.id, 
            title: book.title, 
            description: "Muallif: " + (book.author || 'Noma\'lum'),
            input_message_content: { // Bosganda yuboriladigan xabar
                message_text: `📚 ${book.title || 'Noma\'lum'}\n👤 ${book.author || 'Noma\'lum'}\n📗 ${book.genre || 'Noma\'lum'}`,
                  parse_mode: "HTML"
            },
            reply_markup: { // Xabarga ilova qilinadigan tugma
                  inline_keyboard: [[{ text: "Yuklab Olish 📥", url: book.url }]]
                }
          }));
      }
    }
    
    if (results.length === 0 && query.length >= 2) {
      results.push({ 
        type: "article", 
        id: "1", 
        title: "Natija topilmadi", 
        input_message_content: { message_text: `'${inlineQuery.query}' bo'yicha hech narsa topilmadi.` } 
      });
    }
    
    answerInlineQuery(queryId, results.slice(0, 50), 0); // Keshlamaslik uchun 0
    
  } catch (err) {
    Logger.log("handleInlineQuery xatoligi: " + err);
    try { answerInlineQuery(queryId, [], 0); } catch(e){} 
  }
}
// --- INLINE QIDIRUV TUGADI ---


// --- MENYU VA TUGMALARNI YUBORISH FUNKSIYALARI ---

function sendMainMenu(chatId, isAdmin, firstName) {
  var keyboard = [["Qidirish 🔎", "Janrlar 📚"], ["Yangilar 🆕", "Top 5 🏆"]]; 
  var row3 = [];
  if (SCRIPT_PROPS.getProperty("FEEDBACK_ENABLED") !== "false") row3.push("Murojaat ✍️");
  row3.push("Bot haqida ℹ️");
  keyboard.push(row3);
  if (isAdmin) keyboard.push(["Admin Panel 👑"]);
  var botUsername = "@unilibraryuzbot"; // <-- BOT USERNAME'INI TO'G'RI YOZING
  var greeting = firstName ? `Assalomu alaykum, <b>${firstName}</b>! 👋\n\n` : "Assalomu alaykum! 👋\n\n";
  var text = `${greeting}Elektron kutubxonaga xush kelibsiz. Kerakli bo'limni tanlang.\n\n💡 <b>Qulay funksiya:</b> Istalgan guruhda <code>${botUsername} Kitob nomini</code> deb yozib ham qidirishingiz mumkin.`;
  sendReplyKeyboard(chatId, text, keyboard);
}

/**
 * O'ZGARTIRILDI: "Kitob qo'shish ➕" tugmasi olib tashlandi.
 */
function sendAdminMenu(chatId, customText) {
  var text = customText || "Admin paneli:";
  
  var keyboard = [
    ["Murojaatlar 📥", "Kitobni o'chirish 🗑️"], // O'zgargan qator
    ["Murojaatni 🔄", "Statistika 📈"], // O'zgargan qator
    [{ text: "📊 Web Analitika", web_app: { url: ANALYTICS_URL } }],
    ["Ommaviy xabar 📣", "Orqaga ↩️"] // O'zgargan qator
  ];
  sendReplyKeyboard(chatId, text, keyboard);
}

function sendFeedbackToggleMenu(chatId, messageId) {
  var isEnabled = SCRIPT_PROPS.getProperty("FEEDBACK_ENABLED") !== "false";
  var text = isEnabled ? "Murojaat tizimi YONIQ ✅." : "Murojaat tizimi O'CHIRILGAN 🚫.";
  var keyboard = [[{ text: isEnabled ? "O'chirish 🚫" : "Yoqish ✅", callback_data: isEnabled ? "toggle_feedback_off" : "toggle_feedback_on" }]];
  if (messageId) editMessageText(chatId, messageId, text, keyboard);
  else sendInlineKeyboard(chatId, text, keyboard);
}

function sendBackMenu(chatId, text) {
  sendReplyKeyboard(chatId, text, [["Orqaga ↩️"]]);
}

function sendGenreBrowseKeyboard(chatId) {
    if (!GENRES || GENRES.length === 0) {
        sendMessage(chatId, "Ҳозирча жанрлар рўйхати белгиланмаган.");
        return;
    }
    var keyboard = [];
    var sortedGenres = GENRES.slice().sort(); 
    
    sortedGenres.forEach(function(genre) {
        keyboard.push([{ text: "📗 " + genre, callback_data: "browsegenre_" + genre }]);
    });

    if (keyboard.length === 0) {
        sendMessage(chatId, "Жанрлар бўйича тугмалар яратиб бўлмади.");
        return;
    }
    sendInlineKeyboard(chatId, "Qaysi janrdagi kitoblarni ko'rmoqchisiz?", keyboard);
}

/**
 * O'ZGARTIRILDI: 'size' endi 0 bo'lgani uchun, u 'formatBytes' da ko'rinmaydi
 */
function sendBookListKeyboard(chatId, books, title, messageIdToEdit) {
  var keyboard = books.map(book => {
    var sizeText = book.size ? ` [${formatBytes(book.size)}]` : ""; // Bu endi bo'sh bo'ladi
    return [{ text: `📚 ${book.title} (${book.author})${sizeText}`, callback_data: `getbook_${book.row}` }];
  });
  if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, title, keyboard);
  else sendInlineKeyboard(chatId, title, keyboard);
}

/**
* SAHIFALASH FUNKSIYASI
 */
function sendGenrePage(chatId, genre, page, messageIdToEdit) {
  var PAGE_SIZE = 10;
  
  try {
    var allBooks = findBooksByGenre(genre);
    
    if (allBooks.length === 0) {
      var noBooksText = `Afsuski, '${genre}' janrida kitoblar topilmadi.`;
      if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, noBooksText, []);
      else sendMessage(chatId, noBooksText);
      return;
    }

    var totalBooks = allBooks.length;
    var totalPages = Math.ceil(totalBooks / PAGE_SIZE);
    
    if (page < 1) page = 1;
    if (page > totalPages) page = totalPages;

    var startIndex = (page - 1) * PAGE_SIZE;
    var booksForPage = allBooks.slice(startIndex, startIndex + PAGE_SIZE);

    var keyboard = booksForPage.map(book => {
      var sizeText = book.size ? ` [${formatBytes(book.size)}]` : ""; 
      return [{ text: `📚 ${book.title} (${book.author})${sizeText}`, callback_data: `getbook_${book.row}` }];
    });

    var paginationRow = [];
    if (page > 1) {
      paginationRow.push({ text: "⬅️ Oldingisi", callback_data: `prevpage_${genre}_${page - 1}` });
    }
    
    if (totalPages > 1) {
      paginationRow.push({ text: `${page} / ${totalPages}`, callback_data: "noop" }); // Bosilmaydigan tugma
    }

    if (page < totalPages) {
      paginationRow.push({ text: "Keyingisi ➡️", callback_data: `nextpage_${genre}_${page + 1}` });
    }

    if (paginationRow.length > 0) {
      keyboard.push(paginationRow);
    }
    // <-- XATO SHU YERDA EDI (s olib tashlandi)
    
    var title = `📗 ${genre} janridagi kitoblar (Sahifa ${page}):`;
    
    if (messageIdToEdit) {
      editMessageText(chatId, messageIdToEdit, title, keyboard);
    } else {
      sendInlineKeyboard(chatId, title, keyboard);
    }
    
  } catch (e) {
    Logger.log("sendGenrePage xatosi: " + e);
    if (messageIdToEdit) editMessageText(chatId, messageIdToEdit, "❌ Sahifani yuklashda xatolik yuz berdi.", []);
    else sendMessage(chatId, "❌ Sahifani yuklashda xatolik yuz berdi.");
  }
}
// --- MENYULAR TUGADI ---


// --- TELEGRAM API FUNKSIYALARI ---
function tgFetch(method, payload) {
  var options = { 'method': 'post', 'contentType': 'application/json', 'payload': JSON.stringify(payload), 'muteHttpExceptions': true };
  return UrlFetchApp.fetch(TELEGRAM_API + "/" + method, options);
}

function sendMessage(chatId, text) {
  try { tgFetch("sendMessage", { chat_id: String(chatId), text: text, parse_mode: "HTML" }); } catch(e){ Logger.log("sendMessage xatosi: (" + chatId + ") " + e); }
}

function sendReplyKeyboard(chatId, text, keyboard) {
  try { tgFetch("sendMessage", { chat_id: String(chatId), text: text, reply_markup: JSON.stringify({ keyboard: keyboard, resize_keyboard: true }), parse_mode: "HTML" }); } catch(e){ Logger.log("sendReplyKeyboard xatosi: (" + chatId + ") " + e); }
}

function sendInlineKeyboard(chatId, text, keyboard) {
  try { tgFetch("sendMessage", { chat_id: String(chatId), text: text, reply_markup: JSON.stringify({ inline_keyboard: keyboard }), parse_mode: "HTML" }); } catch(e){ Logger.log("sendInlineKeyboard xatosi: (" + chatId + ") " + e); }
}

/**
 * O'ZGARTIRILDI: Endi bu funksiya Google Drive ID (fileId) orqali fayl yuborish uchun ishlatiladi.
 * Bu funksiya faylni blob qilib olib, multipart/form-data orqali yuboradi.
 * BU FUNKSIYA TO'LIQ ALMASHTIRILDI (Yangi)
 */
function sendDocument(chatId, fileId, caption) {
  var waitMessageId = null;
  try {
    // 1. Foydalanuvchiga kuting xabarini yuborish
    var waitMessageResponse = tgFetch("sendMessage", { chat_id: String(chatId), text: "⏳ Fayl tayyorlanmoqda... Iltimos, kuting." });
    if (waitMessageResponse) {
      try {
        waitMessageId = JSON.parse(waitMessageResponse.getContentText()).result.message_id;
      } catch (ex) { /* xatoni yutib yuborish */ }
    }

    // 2. Google Drive'dan faylni olish
    var file = DriveApp.getFileById(fileId);
    var blob = file.getBlob();
    
    // 3. Telegramga yuborish uchun payload (ma'lumot) tayyorlash
    var payload = {
      'chat_id': String(chatId),
      'caption': caption,
      'document': blob,
      'parse_mode': 'HTML'
    };

    var options = {
      'method': 'post',
      'payload': payload,
      'muteHttpExceptions': true
    };
    
    // 4. Faylni yuborish
    var response = UrlFetchApp.fetch(TELEGRAM_API + "/sendDocument", options);
    var responseData = JSON.parse(response.getContentText());

    // 5. Kutilayotgan xabarni o'chirish
    if (waitMessageId) {
      tgFetch("deleteMessage", { chat_id: String(chatId), message_id: waitMessageId });
    }

    // 6. Xatoliklarni tekshirish
    if (!responseData.ok) {
      Logger.log("sendDocument xatolik javobi: " + response.getContentText());
      if (responseData.description && responseData.description.includes("file is too large")) {
         sendMessage(chatId, "❌ Xatolik: Ushbu fayl hajmi Telegram limiti (50MB) dan katta. Yuborib bo'lmadi.");
      } else {
         sendMessage(chatId, "❌ Faylni yuborishda noma'lum xatolik.");
      }
    }
    // Agar "ok" bo'lsa (muvaffaqiyatli), hech narsa qilmaymiz, fayl yuborildi.

  } catch (e) {
    Logger.log("sendDocument (fayl yuborish) xatosi: (" + chatId + ") " + e);
    // Xatolik bo'lsa ham kutilayotgan xabarni o'chiramiz
    if (waitMessageId) {
      tgFetch("deleteMessage", { chat_id: String(chatId), message_id: waitMessageId });
    }
    // Xatolik turlarini aniqlash
    if (e.message.includes("limit") || e.message.includes("large")) {
      sendMessage(chatId, "❌ Xatolik: Fayl hajmi Google/Telegram limiti (50MB) dan katta.");
    } else if (e.message.includes("Access denied") || e.message.includes("not found")) {
      sendMessage(chatId, "❌ Xatolik: Bot ushbu faylga kira olmadi. Fayl Google Drive'da o'chirilgan yoki botga ruxsat berilmagan.");
    } else {
      sendMessage(chatId, "❌ Faylni yuborishda muammo yuz berdi. Fayl Google Drive'da mavjudligini tekshiring.");
    }
  }
}


function editMessageText(chatId, messageId, text, keyboard) {
  var payload = { chat_id: String(chatId), message_id: messageId, text: text, parse_mode: "HTML" };
  if (keyboard) payload.reply_markup = JSON.stringify({ inline_keyboard: keyboard });
  try { tgFetch("editMessageText", payload); } catch(e){ Logger.log("editMessageText xatosi: (" + chatId + ") " + e); }
}

function answerCallbackQuery(callbackQueryId, text, showAlert) {
  try { tgFetch("answerCallbackQuery", { callback_query_id: callbackQueryId, text: text || "", show_alert: showAlert || false }); } catch(e){ Logger.log("answerCallbackQuery xatosi: " + e); }
}

function answerInlineQuery(queryId, results, cacheTime) {
  try { tgFetch("answerInlineQuery", { inline_query_id: String(queryId), results: results, cache_time: cacheTime || 10 }); } catch(e){ Logger.log("answerInlineQuery xatosi: " + e); }
}
// --- API FUNKSIYALARI TUGADI ---


// --- XIZMAT FUNKSIYALARI ---
function setWebhook() {
  try {
    var webAppUrl = ScriptApp.getService().getUrl();
    var url = TELEGRAM_API + "/setWebhook?url=" + webAppUrl + "&allowed_updates=[\"message\", \"callback_query\", \"inline_query\"]";
    var response = UrlFetchApp.fetch(url);
    Logger.log("Webhook o'rnatildi: " + response.getContentText());
  } catch (e) {
     Logger.log("setWebhook xatosi: " + e);
  }
}

function _CLEAR_ALL_STATES() {
  try {
    if (!statesSheet) {
      Logger.log("States varag'i topilmadi.");
      return;
    }
    var lastRow = statesSheet.getLastRow();
    if (lastRow > 1) {
      statesSheet.deleteRows(2, lastRow - 1);
      Logger.log("Barcha foydalanuvchi holatlari (" + (lastRow - 1) + " ta) muvaffaqiyatli tozalandi.");
      sendMessage(ADMIN_CHAT_ID, "✅ Bot holati tozalandi (States varag'i tozalandi).");
    } else {
      Logger.log("States varag'i bo'sh.");
      sendMessage(ADMIN_CHAT_ID, "ℹ️ Bot holati allaqachon toza edi.");
    }
 } catch (e) {
    Logger.log("_CLEAR_ALL_STATES xatosi: " + e); 
    sendMessage(ADMIN_CHAT_ID, "❌ Bot holatini tozalashda xatolik yuz berdi: " + e.message);
  }
}

function _RUN_BROADCAST() {
  var message = SCRIPT_PROPS.getProperty("broadcast_message");
  if (!message) { Logger.log("Xabar topilmadi."); return; }
  
  var userIds = getAllUserIds();
  Logger.log(userIds.length + " ta foydalanuvchiga yuborish boshlandi...");
  
  var successCount = 0, failCount = 0;
  userIds.forEach((chatId, i) => {
    if (checkIsAdmin(chatId)) { 
      Logger.log("Adminni o'tkazib yuborish: " + chatId);
      successCount++;
      return; 
    }
    try {
      var response = tgFetch("sendMessage", { chat_id: String(chatId), text: message, parse_mode: "HTML", disable_web_page_preview: true });
      var responseData = JSON.parse(response.getContentText());
      if (responseData.ok) successCount++;
      else { failCount++; Logger.log(`Xatolik (${chatId}): ${responseData.description}`); }
    } catch (e) {
      failCount++;
      Logger.log(`Xatolik (${chatId}): ${e}`);
    }
    if (i > 0 && i % 25 == 0) Utilities.sleep(1100);
  });
  
  Logger.log(`Ommaviy xabar yuborish yakunlandi. Muvaffaqiyatli: ${successCount}, Xatolik: ${failCount}`);
  sendMessage(ADMIN_CHAT_ID, `📣 Ommaviy xabar yuborish yakunlandi:\n\n✅ Yuborildi: ${successCount} ta\n❌ Xato: ${failCount} ta`);
  SCRIPT_PROPS.deleteProperty("broadcast_message");
}
// --- KOD TUGADI ---
