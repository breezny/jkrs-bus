import { CheckCircle, X } from 'lucide-react';

const PRICE_PER_SEAT = 1200;

interface SuccessPopupProps {
  seatLabels: string[];
  seatNumbers: number[];
  fullName: string;
  onClose: () => void;
}

export default function SuccessPopup({ seatLabels, seatNumbers, fullName, onClose }: SuccessPopupProps) {
  const total = seatNumbers.length * PRICE_PER_SEAT;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle className="text-green-500" size={36} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-800">จองที่นั่งสำเร็จ!</h2>
            <p className="text-gray-500 text-sm mt-1">JKRs Bus to LingOrm — Phuket</p>
          </div>

          <div className="w-full bg-gray-50 rounded-xl p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">ชื่อผู้โดยสาร</span>
              <span className="font-semibold text-gray-800">{fullName}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-gray-500">หมายเลขที่นั่ง</span>
              <div className="text-right">
                {seatLabels.map((label, i) => (
                  <div key={i} className="font-bold text-blue-600">{label} (#{seatNumbers[i]})</div>
                ))}
              </div>
            </div>
            <div className="border-t border-gray-200 pt-2 flex justify-between">
              <span className="text-gray-500">ยอดรวม</span>
              <span className="font-bold text-green-700 text-base">{total.toLocaleString()} บาท</span>
            </div>
          </div>

          <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
            <p className="font-semibold mb-1">📸 กรุณาแคปหน้าจอนี้ไว้เป็นหลักฐาน</p>
            <p className="text-xs leading-relaxed">เพื่อแสดงเมื่อขึ้นรถ หากไม่มีหลักฐานอาจไม่ได้รับอนุญาตให้ขึ้นรถ</p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl transition-colors"
          >
            จองที่นั่งเพิ่มเติม
          </button>
        </div>
      </div>
    </div>
  );
}
