/*
 * KẾT NỐI KHO PPCT HUB (chỉ đọc)
 * - Đọc tên bài theo tuần (v_nhan_xet_yccd) và YCCĐ đã duyệt (v_nhan_xet_yccd_ki) của lớp 1–5.
 * - Khóa bên dưới là khóa công khai (publishable), kho chỉ cho đọc PPCT đã công bố.
 * - Mất mạng thì dùng bản dự phòng trong ppct-hub-du-phong.js.
 */
(function (root) {
    "use strict";
    const URL_KHO = "https://jxadtcyteinalzketfbh.supabase.co";
    const KHOA_CONG_KHAI = "sb_publishable_a2JA7aO7af3I-leaEEcH1Q_iAdnJd5o";
    const CO_TRANG = 1000;

    const MON = {
        tv: "Tiếng việt", toan: "Toán", dd: "Đạo đức", kh: "Khoa học", tnxh: "Tự nhiên và Xã hội",
        lsdl: "Lịch sử và Địa lý", cn: "TH-CN (Công nghệ)", tin: "Tin học", hdtn: "Hoạt động trải nghiệm",
        amnhac: "Âm nhạc", mithuat: "Mĩ thuật", gdtc: "Giáo dục thể chất"
    };
    const KY = { GK1: [1, 9], CK1: [10, 18], GK2: [19, 27], CK2: [28, 35] };

    const maMon = monId => String(monId || "").replace(/^subj-/, "").replace(/\d+$/, "");
    const gon = s => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
    const duyNhat = arr => Array.from(new Set(arr));

    // Lỗi gõ đã gặp trong kho; chỉ sửa khi hiển thị, không sửa dữ liệu trong kho
    const LOI_GO = [
        [/dộ dài/g, "độ dài"], [/đo dộ(?! dài)/g, "đo độ dài"], [/tạ tấn/g, "tạ, tấn"], [/,(?=[^\s\d])/g, ", "], [/thành phàn/g, "thành phần"], [/ô nhiểm/gi, "ô nhiễm"], [/chuổi/gi, "chuỗi"],
        [/số co hai/g, "số có hai"], [/đợn vị/g, "đơn vị"], [/trải nghệm/g, "trải nghiệm"], [/ vầ /g, " và "], [/ vê /g, " về "],
        [/ôn tâp/gi, "ôn tập"], [/dội ngũ/g, "đội ngũ"], [/ĐHĐN/g, "đội hình đội ngũ"], [/vạch kẻthẳng/g, "vạch kẻ thẳng"],
        [/đặc câu hỏi/g, "đặt câu hỏi"], [/Gòn gàng/g, "Gọn gàng"], [/Giữ gìn tài của/g, "Giữ gìn tài sản của"],
        [/diệp từ/g, "điệp từ"], [/chương trinh/g, "chương trình"], [/Tím ý/g, "Tìm ý"], [/câu kiến/gi, "câu khiến"],
        [/gạch gang/g, "gạch ngang"], [/gach ngang/g, "gạch ngang"], [/tập vẽ dấu/g, "tập về dấu"], [/giờ gia chơi/g, "giờ ra chơi"],
        [/tròng cây/g, "trồng cây"], [/nếu lí do/g, "nêu lí do"], [/câu chuyên/g, "câu chuyện"], [/nnghe/g, "nghe"], [/môt việc/g, "một việc"],
        [/liên kết cấu trong/g, "liên kết câu trong"], [/Viết xin lỗi/g, "Viết lời xin lỗi"], [/việc thường là$/g, "việc thường làm"],
        [/cách đoạn văn/g, "cách viết đoạn văn"], [/Động động tác/g, "Động tác"], [/Động tác động tác/g, "Động tác"], [/chú đề/g, "chủ đề"],
        [/^i tích/g, "Di tích"], [/\s*\|\s*/g, " "], [/tổ ốm/g, "tổ ấm"], [/^lời kêu gọi/g, "Lời kêu gọi"], [/phòng tránh bị xâm hại/gi, "phòng tránh xâm hại"]
    ];
    const DON_VI = [
        [/mi\s*[–-]\s*li\s*[–-]\s*mét/gi, "mi-li-mét"], [/mi\s*[–-]\s*li\s*[–-]\s*lít/gi, "mi-li-lít"],
        [/ki\s*[–-]\s*lô\s*[–-]\s*gam/gi, "ki-lô-gam"], [/ki\s*[–-]\s*lô\s*[–-]\s*mét/gi, "ki-lô-mét"],
        [/đề\s*[–-]\s*xi\s*[–-]\s*mét/gi, "đề-xi-mét"], [/xăng\s*[–-]\s*ti\s*[–-]\s*mét/gi, "xăng-ti-mét"]
    ];

    function suaLoi(s) {
        let t = gon(s);
        LOI_GO.concat(DON_VI).forEach(([a, b]) => { t = t.replace(a, b); });
        return t.replace(/\s+([,;.:?])/g, "$1");
    }

    // Bỏ số bài, số tiết, số trang quanh tên bài
    function tenBai(raw) {
        let t = suaLoi(raw).replace(/^[-–\s]+/, "").replace(/^(Bài|Bìa)\s*\d+\s*[:.]?\s*/i, "").replace(/^Bài\s*:\s*/i, "");
        t = t.replace(/\((có nhớ|không nhớ|qua 10)\)/gi, "$1");
        t = t.replace(/\(\s*(tiết|t)\s*\d+[^)]*\)?.*$/i, "").replace(/\(\s*\d+\s*tiết\s*\).*$/i, "").replace(/\s*[-–]\s*tiết\s*\d+.*$/i, "");
        t = t.replace(/\/?\([^)]*\)?/g, "");
        return gon(t).replace(/^[:\s]+/, "").replace(/[\s.:;,…]+$/, "");
    }

    const BO_QUA = /^(\d+|ôn tập.*|ôt .*|ôn bài.*|kiểm tra.*|đánh giá.*|luyện tập|luyện tập chung|luyện tập, thực hành|luyện tập\s*[-–].*|tổng kết.*|tiết học đầu tiên|hoạt động|đọc mở rộng.*|đmr|tập viết|trưng bày.*|cuối năm.*|giới thiệu nội dung.*|thực hành (kĩ |kỹ )?năng.*|thực hành và trải nghiệm.*|môn bóng rổ|mô hình bài học.*|hồ sơ trải nghiệm|viế|kth.*)$/i;

    // Đổi tên bài thành cụm từ ghép được vào câu nhận xét
    const DOI = [
        [/^(.+?) cần gì để sống.*$/i, (m, x) => "nhu cầu sống của " + x.toLowerCase()], [/^(.+?) sống ở đâu.*$/i, (m, x) => "nơi sống của " + x.toLowerCase()],
        [/^cần làm gì để\s+(.+?)\??$/i, "$1"], [/^không khí có ở đâu[?,\s]*/i, ""],
        [/^(cùng )?khám phá\s+/i, ""], [/^cùng tham gia/i, "tham gia"], [/^cùng vui ở trường$/i, "các hoạt động vui chơi ở trường"],
        [/^kể về gia đình$/i, "các thành viên trong gia đình"], [/^vui đón tết$/i, "ngày Tết"], [/^(làm quen với|tìm hiểu)\s+(?!bạn)/i, ""],
        [/^an toàn (khi|trên)/i, "giữ an toàn $1"], [/^vệ sinh xung quanh nhà/i, "giữ vệ sinh xung quanh nhà"],
        [/^ăn, uống hằng ngày$/i, "ăn, uống hợp lí hằng ngày"], [/^cơ thể em$/i, "các bộ phận của cơ thể"], [/ (xung )?quanh em$/i, " xung quanh"], [/ địa phương em$/i, " địa phương"], [/ quê em$/i, " quê hương"], [/^truyền thống trường em$/i, "truyền thống của trường"], [/^thời tiết luôn thay đổi$/i, "sự thay đổi của thời tiết"], [/\s*\+\s*luyện tập$/i, ""], [/[.,]\s*luyện tập$/i, ""],
        [/ của (chúng )?em$/i, " của mình"], [/ nơi em sống$/i, " nơi mình sống"], [/^em\s+/i, ""],
        [/^nhiều hơn, ít hơn, bằng nhau$/i, "so sánh nhiều hơn, ít hơn, bằng nhau"], [/^mấy và mấy$/i, "tách số, gộp số"],
        [/^dài hơn, ngắn hơn$/i, "so sánh dài hơn, ngắn hơn"], [/^nặng hơn, nhẹ hơn$/i, "so sánh nặng hơn, nhẹ hơn"],
        [/^hơn, kém nhau bao nhiêu$/i, "bài toán hơn, kém nhau bao nhiêu"], [/^chắc chắn, có thể, không thể$/i, "khả năng xảy ra của một sự kiện"],
        [/^một phần mấy$/i, "một phần mấy của một nhóm"], [/^ngày\s*-\s*giờ, giờ\s*-\s*phút$/i, "ngày, giờ, phút"], [/^ngày\s*[–-]\s*tháng$/i, "ngày, tháng"],
        [/^(gam|lít|giây|mét|yến|mi-li-mét|mi-li-lít|ki-lô-gam|ki-lô-mét|đề-xi-mét|xăng-ti-mét)(?=[\s,.]|$)/i, (m, x) => "đơn vị đo " + x.toLowerCase()],
        [/^gia đình của mình$/i, "yêu thương gia đình"], [/^quyền và bổn phận/i, "thực hiện quyền và bổn phận"], [/^lễ phép vâng lời/i, "lễ phép, vâng lời"],
        [/^hành vi xâm hại.*$/i, "phòng tránh xâm hại"], [/^khả năng điều chỉnh cảm xúc$/i, "điều chỉnh cảm xúc"],
        [/^nền nếp sinh hoạt$/i, "giữ nền nếp sinh hoạt"], [/^kĩ năng đặt câu hỏi/i, "đặt câu hỏi"], [/^thực trạng/i, "tìm hiểu thực trạng"],
        [/^cảm xúc của mình$/i, "thể hiện cảm xúc"], [/^luyện tay cho khéo$/i, "rèn đôi tay khéo léo"], [/^gọn gàng,? ngăn nắp$/i, "giữ gọn gàng, ngăn nắp"],
        [/^nhân, chia số thập phân với 10.*$/i, "nhân, chia nhẩm số thập phân"], [/^nam và nữ$/i, "đặc điểm của nam và nữ"], [/ của em(?=\s|$)/gi, " của mình"]
    ];
    const TEN_RIENG = /^(Cộng hoà|Thành phố Hồ|Hồ Chí Minh|Cách mạng tháng)/;
    const TU_CHUNG = /^(Nước|Triều|Sông|Đền|Biển|Vùng|Nhà|Phố|Chùa)\s/;

    function thuongDau(t) {
        if (!t || TEN_RIENG.test(t)) return t;
        const w = t.split(" ");
        const hoa = x => x && x.charAt(0) !== x.charAt(0).toLowerCase();
        if (w.length > 1 && hoa(w[1]) && !TU_CHUNG.test(t)) return t;
        return t.charAt(0).toLowerCase() + t.slice(1);
    }

    function cumTu(raw, ma) {
        let t = tenBai(raw);
        if (ma === "hdtn") {
            if (/^(SHDC|SHL|SH |Sinh hoạt|Sinh hoạt sao)/i.test(t)) return "";
            t = t.replace(/^(HĐTCĐ|HĐGD theo chủ đề|Hoạt động (giáo dục )?theo chủ đề)\s*:\s*/i, "");
        }
        if (!t || BO_QUA.test(t)) return "";
        DOI.forEach(([a, b]) => { t = t.replace(a, b); });
        t = gon(t).replace(/[;]\s*/g, ", ").replace(/\.\s+(\S)/g, (m, c) => ", " + c.toLowerCase()).replace(/[\s.:,…?!]+$/, "").replace(/[…]/g, "");
        return thuongDau(t);
    }

    // Bài mở đầu ở tuần cuối của kì rồi học tiếp sang kì sau: để sang kì sau, vì lúc nhận xét chưa học xong
    function locTheoKy(rows, ky) {
        const [a, b] = KY[ky];
        const tuan = new Map();
        rows.forEach(r => {
            const k = tenBai(r[1]).toLowerCase();
            if (!tuan.has(k)) tuan.set(k, []);
            tuan.get(k).push(r[0]);
        });
        return rows.filter(r => {
            if (r[0] < a || r[0] > b) return false;
            const w = tuan.get(tenBai(r[1]).toLowerCase());
            return !(b < 35 && Math.min(...w) === b && Math.max(...w) > b);
        });
    }

    const AM = new Set("a b c e ê o ô d đ ơ i k h l u ư ch kh m n g gi gh nh ng ngh r s t tr th ph qu v x y p ă â".split(" "));
    function hocVan(ten) {
        const am = duyNhat(ten.replace(/,?\s*dấu.*$/i, "").toLowerCase().split(/[\s,]+/).filter(Boolean));
        if (!am.length || am.some(x => x.length > 4)) return "";
        const laAm = am.filter(x => AM.has(x));
        return laAm.length ? `âm ${laAm.join(", ")}` : `vần ${am.join(", ")}`;
    }

    function dongTiengViet(rows, lop) {
        const m = { "Học vần": [], "Đọc": [], "Luyện từ và câu": [], "Viết": [], "Chính tả, chữ viết": [], "Nói và nghe": [] };
        rows.forEach(([tuan, raw]) => {
            let t = suaLoi(raw).replace(/^[-–\s]+/, "");
            if (lop === 1) {
                const ten = tenBai(t);
                if (!ten || BO_QUA.test(ten) || /^làm quen|^luyện viết|^luyện tập|^tổng kết/i.test(ten)) return;
                const van = tuan <= 18 ? hocVan(ten) : ""; // học kì II lớp 1 chuyển sang bài đọc
                if (van) m["Học vần"].push(van); else m["Đọc"].push(ten);
                return;
            }
            const p = t.match(/^(Đọc|LTVC|Luyện từ và câu|Viết|Viêt|Nói và nghe|Luyện viết đoạn|Luyện tập)\s*:?\s+?(.*)$/i) || t.match(/^(Đọc|LTVC|Luyện từ và câu|Viết|Viêt|Nói và nghe|Luyện viết đoạn|Luyện tập)\s*:\s*(.*)$/i);
            if (!p || /^đọc mở rộng/i.test(t)) return;
            const nhan = p[1].toLowerCase();
            const nd = tenBai(p[2]);
            if (!nd || /^(viế|đọc mở rộng)$/i.test(nd)) return;
            if (nhan === "đọc") { m["Đọc"].push(nd.replace(/;/g, ",")); return; }
            if (nhan === "nói và nghe") { m["Nói và nghe"].push(nd.replace(/;/g, ",")); return; }
            if (/^(ôn )?(viết )?chữ hoa/i.test(nd)) { m["Chính tả, chữ viết"].push("viết chữ hoa"); return; }
            if (/^(nghe|nhớ)\s*[-–]\s*viết/i.test(nd)) { m["Chính tả, chữ viết"].push("nghe – viết"); return; }
            const laViet = /^(luyện viết|viết(?! hoa)|lập|tìm ý|tìm hiểu cách viết|hướng dẫn cách viết|luyện tập lập)/i;
            if (nhan === "viết" || nhan === "viêt" || nhan === "luyện viết đoạn" || (nhan === "luyện tập" && laViet.test(nd))) {
                if (/^(trả bài|đánh giá|quan sát|tìm hiểu đoạn)/i.test(nd)) return;
                const v = nd.replace(/^(tìm hiểu cách|hướng dẫn cách|luyện tập|luyện)\s+(?=viết|lập)/i, "").replace(/;/g, ",").replace(/\.+$/, "");
                if (laViet.test(v)) m["Viết"].push(v.charAt(0).toLowerCase() + v.slice(1).replace(/ của em(?=\s|$)/g, " của mình").replace(/^iết Giấy/, "iết giấy"));
                return;
            }
            nd.split(/\s*[;.]\s*/).forEach(x => {
                let y = gon(x).replace(/^luyện tập\s+(về\s+)?/i, "").replace(/^(ôn|nhận biết)\s+/i, "").replace(/^cách dùng và công dụng của/i, "cách dùng").replace(/^sử dụng từ điển$/i, "cách dùng từ điển").replace(/^so sánh$/i, "biện pháp so sánh");
                if (!y || y.length < 3 || /^(mrvt|mở rộng vốn từ)/i.test(y)) return;
                m["Luyện từ và câu"].push(y.charAt(0).toLowerCase() + y.slice(1));
            });
        });
        return Object.keys(m).filter(k => m[k].length).map(k => `${k}: ${duyNhat(m[k]).join("; ")}`);
    }

    function dongAmNhac(rows) {
        const hat = [], khac = [];
        rows.forEach(([, raw]) => {
            const t = suaLoi(raw).replace(/^[-–\s]+/, "");
            const re = /(?:^|[\s.–-])(?:hát|bài hát)\s*:?\s+(?!cùng)([^.:;+]+?)(?=\s*(?:[-–+.,]\s*)*(?:lí thuyết|nghe nhạc|đọc nhạc|thường thức|nhạc cụ|vận dụng|$)|[.;+])/i;
            const m = /^(ôn |ôn tập )?(bài )?hát/i.test(t) && t.match(re);
            if (m) { const x = gon(m[1]).replace(/[\s,.–-]+$/, ""); if (x) hat.push(x.charAt(0).toUpperCase() + x.slice(1)); }
            if (/đọc nhạc/i.test(t)) khac.push("đọc nhạc");
            if (/nhạc cụ/i.test(t) && !/thường thức/i.test(t)) khac.push("gõ đệm nhạc cụ");
            if (/nghe nhạc|thường thức/i.test(t)) khac.push("nghe và cảm nhận âm nhạc");
        });
        const out = [];
        if (hat.length) out.push(`Hát: ${duyNhat(hat).join("; ")}`);
        if (khac.length) out.push(`Hoạt động âm nhạc: ${duyNhat(khac).join("; ")}`);
        return out;
    }

    // Trả về các dòng "Nhãn: nội dung; nội dung" đúng dạng mà phần viết nhận xét đang đọc
    function taoDong(rows, ma, lop, ky) {
        const r = locTheoKy(rows, ky).sort((x, y) => x[0] - y[0]);
        if (ma === "tv") return dongTiengViet(r, lop);
        if (ma === "amnhac") return dongAmNhac(r);
        const daCo = new Set(), theoTuan = new Map();
        r.forEach(([tuan, raw]) => {
            const c = cumTu(raw, ma);
            if (!c || c.length < 3 || daCo.has(c.toLowerCase())) return;
            daCo.add(c.toLowerCase());
            if (!theoTuan.has(tuan)) theoTuan.set(tuan, []);
            theoTuan.get(tuan).push(c);
        });
        return Array.from(theoTuan).map(([t, ds]) => `Tuần ${t}: ${ds.join("; ")}`);
    }

    function locYccd(ds) {
        return ds.map(x => gon(x)).filter(x => x.length > 15 && !/^[+\d]|:$|→/.test(x) && x !== x.toUpperCase());
    }

    // ---------- Trạng thái ----------
    const kho = {};          // lop -> { nguon, luc, bai: { ma: [[tuan, ten]] }, yccd: { ma: { ky|"NAM": [..] } } }
    const dem = {};
    const dangTai = {};

    function napDuPhong() {
        const d = root.PPCT_HUB_DU_PHONG;
        if (!d) return;
        Object.keys(d.bai).forEach(lop => {
            if (!kho[lop]) kho[lop] = { nguon: "du_phong", luc: d.ngay, bai: d.bai[lop], yccd: d.yccd[lop] || {} };
        });
    }

    function dong(lop, ky, mon) {
        const k = kho[lop];
        const ma = Object.keys(MON).find(x => MON[x] === mon);
        if (!k || !ma || !KY[ky] || !k.bai[ma]) return [];
        const key = `${lop}_${ky}_${ma}`;
        if (!dem[key]) dem[key] = taoDong(k.bai[ma], ma, Number(lop), ky);
        return dem[key];
    }

    function yccd(lop, ky, mon) {
        const ma = Object.keys(MON).find(x => MON[x] === mon);
        const y = kho[lop] && ma && kho[lop].yccd[ma];
        if (!y) return { ds: [], caNam: false };
        if (y[ky] && y[ky].length) return { ds: y[ky], caNam: false };
        return { ds: y.NAM || [], caNam: true };
    }

    async function doc(bang, query) {
        const ds = [];
        for (let tu = 0; tu < 20000; tu += CO_TRANG) {
            const ngat = new AbortController();
            const hen = setTimeout(() => ngat.abort(), 12000);
            try {
                const res = await root.fetch(`${URL_KHO}/rest/v1/${bang}?${query}&limit=${CO_TRANG}&offset=${tu}`, { headers: { apikey: KHOA_CONG_KHAI }, signal: ngat.signal });
                if (!res.ok) throw new Error("PPCT Hub trả lỗi " + res.status);
                const phan = await res.json();
                if (!Array.isArray(phan)) throw new Error("PPCT Hub trả dữ liệu lạ");
                ds.push(...phan);
                if (phan.length < CO_TRANG) return ds;
            } finally { clearTimeout(hen); }
        }
        return ds;
    }

    function gomBai(rows) {
        const bai = {};
        rows.forEach(r => { const ma = maMon(r.mon_id); (bai[ma] = bai[ma] || []).push([Number(r.tuan), gon(r.ten_bai)]); });
        return bai;
    }
    function gomYccd(rows) {
        const y = {};
        rows.forEach(r => {
            const ma = maMon(r.mon_id), ky = r.ki_goc === "CN" ? "CK2" : (r.ki_goc || "NAM");
            y[ma] = y[ma] || {};
            (y[ma][ky] = y[ma][ky] || []).push(r.mo_ta);
        });
        Object.values(y).forEach(o => Object.keys(o).forEach(k => { o[k] = duyNhat(locYccd(o[k])); }));
        return y;
    }

    // Tải mới một lớp. Lỗi thì giữ nguyên dữ liệu đang có.
    function tai(lop, batBuoc) {
        lop = String(lop);
        if (dangTai[lop]) return dangTai[lop];
        if (!batBuoc && kho[lop] && kho[lop].nguon === "truc_tiep") return Promise.resolve(true);
        dangTai[lop] = (async () => {
            try {
                const [b, y] = await Promise.all([
                    doc("v_nhan_xet_yccd", `select=mon_id,tuan,ten_bai&bo_sach=eq.kntt&lop=eq.${lop}&order=mon_id,tuan,thu_tu_bai,bai_id`),
                    doc("v_nhan_xet_yccd_ki", `select=mon_id,ki_goc,mo_ta&da_duyet=is.true&lop=eq.${lop}&order=mon_id,nguon,ki_goc,thu_tu,yccd_ma`)
                ]);
                if (!b.length) throw new Error("PPCT Hub chưa có bài của lớp " + lop);
                kho[lop] = { nguon: "truc_tiep", luc: new Date().toISOString(), bai: gomBai(b), yccd: gomYccd(y) };
                Object.keys(dem).filter(k => k.startsWith(lop + "_")).forEach(k => delete dem[k]);
                return true;
            } catch (err) {
                if (root.console) root.console.warn("PPCT Hub:", err.message);
                return false;
            } finally { delete dangTai[lop]; }
        })();
        return dangTai[lop];
    }

    napDuPhong();
    root.PPCTHub = { tai, dong, yccd, trangThai: lop => kho[lop] ? { nguon: kho[lop].nguon, luc: kho[lop].luc } : null, MON, _gomBai: gomBai, _gomYccd: gomYccd };
})(typeof window !== "undefined" ? window : globalThis);
