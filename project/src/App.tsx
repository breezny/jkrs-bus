import { useEffect, useState, useRef } from 'react';
import { Bus, Users, Banknote, Phone, User, Clock, Paperclip, AlertCircle, BadgeDollarSign } from 'lucide-react';
import { supabase, type Booking } from './lib/supabase';
import SeatButton from './components/SeatButton';
import SuccessPopup from './components/SuccessPopup';

// ─────────────────────────────────────────────────────────────
// Seat Layout — 41 seats total
//
// Row A (1):   A1 A2 │aisle│ A3 A4   seats  1–4
// Row B (2):   B1 B2 │aisle│ B3 B4   seats  5–8
// Row C (3):   C1 C2 │aisle│ C3 C4   seats  9–12
// Row D (4):   D1 D2 │aisle│ D3 D4   seats 13–16
// Row E (5):   E1 E2 │aisle│ E3 E4   seats 17–20
// Row F (6):   🚪บันได  🚿ห้องสุขา │aisle│ F3 F4   seats 21–22
// Row G (7):   G1 G2 │aisle│ G3 G4   seats 23–26
// Row H (8):   H1 H2 │aisle│ H3 H4   seats 27–30
// Row I (9):   I1 I2 │aisle│ I3 I4   seats 31–34
// Row J (10):  J1 J2 │aisle│ ──  ──  seats 35–36
// Row K (back): K1 K2 K3 K4 K5       seats 37–41
// Total = 20 + 2 + 12 + 2 + 5 = 41 ✓
// ─────────────────────────────────────────────────────────────

const PRICE_PER_SEAT = 1200;
const MAX_SEATS = 2;

interface SeatCell  { type: 'seat';    num: number; label: string }
interface AisleCell { type: 'aisle' }
interface SpecialCell { type: 'special'; icon: string; text: string }
interface EmptyCell { type: 'empty' }
type Cell = SeatCell | AisleCell | SpecialCell | EmptyCell;

const s = (num: number, label: string): SeatCell => ({ type: 'seat', num, label });
const AL: AisleCell   = { type: 'aisle' };
const EM: EmptyCell   = { type: 'empty' };
const sp = (icon: string, text: string): SpecialCell => ({ type: 'special', icon, text });

const SEAT_ROWS: Cell[][] = [
  [s(1,'A1'),  s(2,'A2'),  AL, s(3,'A3'),  s(4,'A4')],
  [s(5,'B1'),  s(6,'B2'),  AL, s(7,'B3'),  s(8,'B4')],
  [s(9,'C1'),  s(10,'C2'), AL, s(11,'C3'), s(12,'C4')],
  [s(13,'D1'), s(14,'D2'), AL, s(15,'D3'), s(16,'D4')],
  [s(17,'E1'), s(18,'E2'), AL, s(19,'E3'), s(20,'E4')],
  [sp('🚪','บันได'), sp('🚿','ห้องสุขา'), AL, s(21,'F3'), s(22,'F4')],
  [s(23,'G1'), s(24,'G2'), AL, s(25,'G3'), s(26,'G4')],
  [s(27,'H1'), s(28,'H2'), AL, s(29,'H3'), s(30,'H4')],
  [s(31,'I1'), s(32,'I2'), AL, s(33,'I3'), s(34,'I4')],
  [s(35,'J1'), s(36,'J2'), AL, EM, EM],
];

const BACK_ROW: SeatCell[] = [
  s(37,'K1'), s(38,'K2'), s(39,'K3'), s(40,'K4'), s(41,'K5'),
];

const SEAT_LABELS = new Map<number, string>([
  ...SEAT_ROWS.flatMap(r => r.filter((c): c is SeatCell => c.type === 'seat').map(c => [c.num, c.label] as [number, string])),
  ...BACK_ROW.map(c => [c.num, c.label] as [number, string]),
]);

const TOTAL_SEATS = 41;

// ─────────────────────────────────────────────────────────────

function App() {
  const [bookedSeats,    setBookedSeats]    = useState<Set<number>>(new Set());
  const [selectedSeats,  setSelectedSeats]  = useState<number[]>([]);
  const [fullName,       setFullName]       = useState('');
  const [phone,          setPhone]          = useState('');
  const [transferDt,     setTransferDt]     = useState('');
  const [slipFile,       setSlipFile]       = useState<File | null>(null);
  const [slipPreview,    setSlipPreview]    = useState<string | null>(null);
  const [submitting,     setSubmitting]     = useState(false);
  const [error,          setError]          = useState<string | null>(null);
  const [successData,    setSuccessData]    = useState<{ labels: string[]; nums: number[]; name: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef      = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadBookedSeats();
    const ch = supabase
      .channel('bookings_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, loadBookedSeats)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  async function loadBookedSeats() {
    const { data } = await supabase.from('bookings').select('seat_number');
    if (data) setBookedSeats(new Set((data as Pick<Booking,'seat_number'>[]).map(b => b.seat_number)));
  }

  function handleSeatSelect(num: number) {
    if (bookedSeats.has(num)) return;
    setError(null);
    setSelectedSeats(prev => {
      if (prev.includes(num)) return prev.filter(n => n !== num);
      if (prev.length >= MAX_SEATS) {
        setError(`เลือกได้สูงสุด ${MAX_SEATS} ที่นั่ง`);
        return prev;
      }
      return [...prev, num];
    });
  }

  function handleSlipChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('ขนาดไฟล์ต้องไม่เกิน 5MB'); return; }
    setSlipFile(file);
    setSlipPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selectedSeats.length === 0) { setError('กรุณาเลือกที่นั่งอย่างน้อย 1 ที่นั่ง'); return; }
    if (!fullName.trim())   { setError('กรุณากรอกชื่อ-นามสกุล'); return; }
    if (!phone.trim())      { setError('กรุณากรอกเบอร์โทรศัพท์'); return; }
    if (!transferDt)        { setError('กรุณาระบุวัน-เวลาที่โอนเงิน'); return; }
    if (!slipFile)          { setError('กรุณาแนบสลิปการโอนเงิน'); return; }

    setSubmitting(true);
    try {
      // Upload slip once, share URL across all seat rows
      const ext = slipFile.name.split('.').pop();
      const fileName = `slip_${Date.now()}_seats${selectedSeats.join('-')}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('payment-slips')
        .upload(fileName, slipFile, { cacheControl: '3600', upsert: false });
      if (upErr) throw new Error('อัพโหลดสลิปไม่สำเร็จ: ' + upErr.message);

      const { data: urlData } = supabase.storage.from('payment-slips').getPublicUrl(fileName);
      const slipUrl = urlData.publicUrl;
      const isoTime = new Date(transferDt).toISOString();

      // Insert a row per seat — DB unique constraint enforces first-come-first-served
      const rows = selectedSeats.map(num => ({
        seat_number: num,
        seat_label:  SEAT_LABELS.get(num) ?? `#${num}`,
        full_name:   fullName.trim(),
        phone:       phone.trim(),
        transfer_datetime: isoTime,
        slip_url:    slipUrl,
      }));

      const { error: insErr } = await supabase.from('bookings').insert(rows);
      if (insErr) {
        if (insErr.code === '23505') {
          setError('ที่นั่งบางที่ถูกจองไปแล้ว กรุณาเลือกที่นั่งใหม่');
          loadBookedSeats();
          setSelectedSeats([]);
        } else {
          throw new Error(insErr.message);
        }
        setSubmitting(false);
        return;
      }

      setSuccessData({
        labels: selectedSeats.map(n => SEAT_LABELS.get(n) ?? `#${n}`),
        nums:   selectedSeats,
        name:   fullName.trim(),
      });
      setSelectedSeats([]);
      setFullName(''); setPhone(''); setTransferDt('');
      setSlipFile(null); setSlipPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadBookedSeats();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  }

  const available = TOTAL_SEATS - bookedSeats.size;
  const totalPrice = selectedSeats.length * PRICE_PER_SEAT;

  function renderCell(cell: Cell, key: string | number) {
    if (cell.type === 'aisle') {
      return <div key={key} className="w-5 flex-shrink-0" />;
    }
    if (cell.type === 'special') {
      return (
        <div
          key={key}
          className="flex-1 min-w-0 rounded-md bg-amber-50 border border-amber-200 flex flex-col items-center justify-center text-center px-0.5 gap-0.5"
          style={{ aspectRatio: '2/1' }}
        >
          <span className="text-sm leading-none">{cell.icon}</span>
          <span className="text-amber-600 text-[8px] leading-tight font-medium">{cell.text}</span>
        </div>
      );
    }
    if (cell.type === 'empty') {
      return <div key={key} className="flex-1 min-w-0" style={{ aspectRatio: '2/1' }} />;
    }
    return (
      <div key={key} className="flex-1 min-w-0">
        <SeatButton
          seatNumber={cell.num}
          label={cell.label}
          isBooked={bookedSeats.has(cell.num)}
          isSelected={selectedSeats.includes(cell.num)}
          onSelect={handleSeatSelect}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Sarabun', system-ui, sans-serif" }}>
      {/* ── Header ── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              <Bus size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-800 leading-tight">JKRs Bus to LingOrm</h1>
              <p className="text-xs text-slate-500">Phuket — First Come, First Served</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-full px-3 py-1.5 flex-shrink-0">
            <Users size={13} />
            <span className="text-sm font-bold">{available}/{TOTAL_SEATS}</span>
            <span className="text-xs text-blue-400 hidden sm:inline">ที่ว่าง</span>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-4 pb-12">

        {/* ── Seat Map ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {/* legend */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">แผนผังที่นั่ง</h2>
            <div className="flex items-center gap-2.5 text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-green-200 border border-green-400 inline-block"></span>ว่าง</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-blue-600 inline-block"></span>เลือก</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-gray-200 inline-block"></span>จองแล้ว</span>
            </div>
          </div>

          {/* front of bus */}
          <div className="mx-4 mt-3 mb-2 flex items-center gap-2 text-[11px] text-slate-400">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="px-2">▲ หน้ารถ (คนขับ)</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* rows A-J */}
          <div className="px-3 space-y-1.5">
            {SEAT_ROWS.map((row, ri) => (
              <div key={ri} className="flex gap-1.5 items-center">
                {row.map((cell, ci) => renderCell(cell, ci))}
              </div>
            ))}
          </div>

          {/* back row K */}
          <div className="px-3 mt-1.5 pb-3">
            <div className="border-t border-slate-100 pt-1.5">
              <div className="text-center text-[10px] text-slate-400 mb-1">— แถวหลังสุด —</div>
              <div className="flex gap-1.5">
                {BACK_ROW.map(cell => (
                  <div key={cell.num} className="flex-1 min-w-0">
                    <SeatButton
                      seatNumber={cell.num}
                      label={cell.label}
                      isBooked={bookedSeats.has(cell.num)}
                      isSelected={selectedSeats.includes(cell.num)}
                      onSelect={handleSeatSelect}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Price Summary ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-4 py-3 flex items-center gap-2 border-b border-slate-100">
            <BadgeDollarSign size={15} className="text-green-600" />
            <h2 className="font-semibold text-slate-800 text-sm">สรุปการเลือก</h2>
            <span className="ml-auto text-xs text-slate-400">(เลือกได้สูงสุด {MAX_SEATS} ที่นั่ง)</span>
          </div>

          {selectedSeats.length === 0 ? (
            <div className="px-4 py-4 text-center text-sm text-slate-400">
              แตะที่นั่งสีเขียวด้านบนเพื่อเลือก
            </div>
          ) : (
            <div className="px-4 py-3 space-y-2">
              {selectedSeats.map(num => (
                <div key={num} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-10 h-5 rounded bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                      {SEAT_LABELS.get(num)}
                    </span>
                    <span className="text-slate-600">ที่นั่ง #{num}</span>
                  </div>
                  <span className="font-semibold text-slate-700">{PRICE_PER_SEAT.toLocaleString()} บาท</span>
                </div>
              ))}
              <div className="border-t border-slate-100 pt-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">ยอดรวมทั้งหมด</span>
                <span className="text-lg font-bold text-green-600">{totalPrice.toLocaleString()} บาท</span>
              </div>
            </div>
          )}
        </section>

        {/* ── Booking Form ── */}
        <div ref={formRef}>
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800 text-sm">ข้อมูลผู้โดยสารและการชำระเงิน</h2>
            </div>
            <div className="px-4 py-4 space-y-4">

              {/* Name */}
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-600 mb-1.5">
                  <User size={12} />ชื่อ-นามสกุล
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="หลิงออม เศรษฐรัตนคอง"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-600 mb-1.5">
                  <Phone size={12} />เบอร์โทรศัพท์
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="0xx-xxx-xxxx"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {/* Bank info */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-3.5 space-y-2 border border-green-200">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-green-800">
                  <Banknote size={14} />
                  โอนเงินมาที่บัญชีนี้
                </div>
                <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                  <span className="text-slate-500 leading-5">เลขบัญชี</span>
                  <span className="font-bold text-slate-800 tracking-widest text-sm leading-5">2301206146</span>
                  <span className="text-slate-500 leading-5">ธนาคาร</span>
                  <span className="font-semibold text-slate-800 leading-5">กสิกรไทย (KBank)</span>
                  <span className="text-slate-500 leading-5">ชื่อบัญชี</span>
                  <span className="font-semibold text-slate-800 leading-5">โชติรส ชมภูบุตร</span>
                  {selectedSeats.length > 0 && (
                    <>
                      <span className="text-slate-500 leading-5">จำนวนเงิน</span>
                      <span className="font-bold text-green-700 text-sm leading-5">{totalPrice.toLocaleString()} บาท</span>
                    </>
                  )}
                </div>
              </div>

              {/* Transfer datetime */}
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-600 mb-1.5">
                  <Clock size={12} />วัน-เวลาที่โอนเงิน
                </label>
                <input
                  type="datetime-local"
                  value={transferDt}
                  onChange={e => setTransferDt(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {/* Slip upload */}
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-slate-600 mb-1.5">
                  <Paperclip size={12} />แนบสลิปการโอนเงิน
                  <span className="text-slate-400 font-normal ml-1">(ไฟล์ภาพ สูงสุด 5MB)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSlipChange}
                  className="hidden"
                  id="slip-upload"
                />
                <label
                  htmlFor="slip-upload"
                  className="flex flex-col items-center justify-center gap-2 w-full border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl py-4 cursor-pointer transition-colors"
                >
                  {slipPreview ? (
                    <img src={slipPreview} alt="slip" className="h-24 object-contain rounded-lg" />
                  ) : (
                    <>
                      <Paperclip size={20} className="text-slate-400" />
                      <span className="text-sm text-slate-500">แตะเพื่อเลือกรูปสลิป</span>
                    </>
                  )}
                </label>
                {slipFile && (
                  <p className="text-xs text-green-600 mt-1 ml-1 truncate">{slipFile.name}</p>
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-sm text-red-700">
                  <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors text-sm shadow-sm"
              >
                {submitting ? 'กำลังดำเนินการ...' : `ยืนยันการจอง${selectedSeats.length > 0 ? ` (${totalPrice.toLocaleString()} บาท)` : ''}`}
              </button>

              <p className="text-center text-xs text-slate-400">
                ที่นั่งจะถูกจองทันทีเมื่อกดยืนยัน (First-come, First-served)
              </p>
            </div>
          </form>
        </div>
      </main>

      {successData && (
        <SuccessPopup
          seatLabels={successData.labels}
          seatNumbers={successData.nums}
          fullName={successData.name}
          onClose={() => setSuccessData(null)}
        />
      )}
    </div>
  );
}

export default App;
