interface SeatButtonProps {
  seatNumber: number;
  label: string;
  isBooked: boolean;
  isSelected: boolean;
  onSelect: (num: number) => void;
}

export default function SeatButton({ seatNumber, label, isBooked, isSelected, onSelect }: SeatButtonProps) {
  if (isBooked) {
    return (
      <div className="w-full rounded-md bg-gray-200 text-gray-400 text-[11px] font-semibold flex items-center justify-center cursor-not-allowed select-none" style={{ aspectRatio: '2/1' }}>
        {label}
      </div>
    );
  }

  if (isSelected) {
    return (
      <button
        onClick={() => onSelect(seatNumber)}
        className="w-full rounded-md bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-blue-400 ring-offset-1 shadow-md select-none transition-all duration-150"
        style={{ aspectRatio: '2/1' }}
      >
        {label}
      </button>
    );
  }

  return (
    <button
      onClick={() => onSelect(seatNumber)}
      className="w-full rounded-md bg-green-100 text-green-800 border border-green-300 text-[11px] font-semibold flex items-center justify-center hover:bg-green-200 active:scale-95 select-none transition-all duration-150"
      style={{ aspectRatio: '2/1' }}
    >
      {label}
    </button>
  );
}
