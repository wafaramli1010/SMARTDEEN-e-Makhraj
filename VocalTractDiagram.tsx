import makhrajImg from '../assets/rajah makhraj.jpeg';

interface VocalTractDiagramProps {
  selected?: string | null;
  onSelect?: (id: string) => void;
}

export function VocalTractDiagram({ selected, onSelect }: VocalTractDiagramProps) {
  const hotspots = [
    { id: 'al-jauf', label: 'Al-Jauf', top: '38%', left: '32%', width: '60px', height: '36px' },
    { id: 'al-khaisyum', label: 'Al-Khaisyum', top: '40%', left: '50%', width: '55px', height: '35px' },
    { id: 'al-lisan', label: 'Al-Lisan', top: '56%', left: '42%', width: '65px', height: '40px' },
    { id: 'asy-syafatain', label: 'Asy-Syafatain', top: '52%', left: '34%', width: '35px', height: '30px' },
    { id: 'al-halq', label: 'Al-Halq', top: '70%', left: '46%', width: '50px', height: '55px' },
  ];

  return (
    <div className="relative w-full max-w-[340px] aspect-[4/3] rounded-xl overflow-hidden bg-white select-none">
      <img
        src={makhrajImg}
        alt="Lima Organ Utama Makhraj"
        className="w-full h-full object-contain pointer-events-none"
      />

      {/* Titik Sentuhan Interaktif */}
      {hotspots.map((spot) => {
        const isSelected = selected === spot.id;
        return (
          <button
            key={spot.id}
            type="button"
            onClick={() => onSelect && onSelect(spot.id)}
            style={{
              top: spot.top,
              left: spot.left,
              width: spot.width,
              height: spot.height,
            }}
            className={`absolute rounded-xl transition-all duration-200 cursor-pointer -translate-x-1/2 -translate-y-1/2 ${
              isSelected
                ? 'bg-emerald-500/30 ring-2 ring-emerald-600 scale-105'
                : 'hover:bg-emerald-400/20 active:scale-95'
            }`}
            title={`Pilih ${spot.label}`}
            aria-label={spot.label}
          />
        );
      })}
    </div>
  );
}