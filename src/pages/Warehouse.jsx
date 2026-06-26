import React, { useState } from 'react';
import { Warehouse as WarehouseIcon, MapPin, Package } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { WAREHOUSES, RACKS, SHELVES } from '@/lib/constants';

export default function Warehouse() {
  const { products } = useApp();
  const [selectedWarehouse, setSelectedWarehouse] = useState(WAREHOUSES[0]);
  const [selectedRack,      setSelectedRack]      = useState(null);

  const productsInLocation = (locationCode) =>
    products.filter(p => (p.WarehouseLocation || '').includes(locationCode));

  const locationCode = (rack, shelf) => {
    const w = selectedWarehouse.split(' ')[1]; // A, B, C
    const r = rack.split(' ')[1];              // A, B, C, D
    const s = shelf.split(' ')[1];             // 01, 02…
    return `${w}-${r}-${s}`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Warehouse Locations</h1>
          <p className="page-subtitle">Rack / Bin management — Location code: A-01-01</p>
        </div>
      </div>

      {/* Warehouse tabs */}
      <div className="flex gap-2 mb-6">
        {WAREHOUSES.map(wh => (
          <button
            key={wh}
            onClick={() => { setSelectedWarehouse(wh); setSelectedRack(null); }}
            className={`px-5 py-2 rounded-xl font-semibold text-sm transition-all ${
              selectedWarehouse === wh
                ? 'bg-brand-red text-white shadow-brand'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-brand-red'
            }`}
          >
            <WarehouseIcon size={14} className="inline mr-1" />
            {wh}
          </button>
        ))}
      </div>

      {/* Rack/Shelf grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {RACKS.map(rack => (
          <div
            key={rack}
            className={`card cursor-pointer transition-all hover:shadow-brand ${selectedRack === rack ? 'ring-2 ring-brand-red' : ''}`}
            onClick={() => setSelectedRack(selectedRack === rack ? null : rack)}
          >
            <div className="card-header">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center">
                  <WarehouseIcon size={16} className="text-brand-red" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">{rack}</p>
                  <p className="text-xs text-gray-400">{selectedWarehouse}</p>
                </div>
              </div>
              <span className="text-xs font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                {selectedWarehouse.split(' ')[1]}-{rack.split(' ')[1]}
              </span>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-5 gap-1.5">
                {SHELVES.map(shelf => {
                  const code = locationCode(rack, shelf);
                  const prods = productsInLocation(code);
                  return (
                    <div
                      key={shelf}
                      title={`${code}: ${prods.length} products`}
                      className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-bold transition-all ${
                        prods.length > 0
                          ? 'bg-brand-red text-white shadow-sm hover:bg-brand-red-dark'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      <span className="text-xs leading-none">{shelf.split(' ')[1]}</span>
                      {prods.length > 0 && <span className="text-xs leading-none mt-0.5 opacity-80">{prods.length}</span>}
                    </div>
                  );
                })}
              </div>

              {selectedRack === rack && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Products in {rack}</p>
                  {SHELVES.map(shelf => {
                    const code = locationCode(rack, shelf);
                    const prods = productsInLocation(code);
                    if (!prods.length) return null;
                    return prods.map(p => (
                      <div key={`${code}-${p.ProductID}`} className="flex items-center gap-2 text-sm">
                        <MapPin size={12} className="text-brand-red flex-shrink-0" />
                        <span className="font-mono text-xs text-gray-500">{code}</span>
                        <span className="flex-1 truncate">{p.ProductName}</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{p.CurrentStock}</span>
                      </div>
                    ));
                  })}
                  {SHELVES.every(s => !productsInLocation(locationCode(rack, s)).length) && (
                    <p className="text-xs text-gray-400 italic">No products assigned to this rack</p>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-6 flex items-center gap-6 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-brand-red" />
          <span>Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700" />
          <span>Empty</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-brand-red" />
          <span>Location Code: <span className="font-mono font-semibold">W-R-S</span> (Warehouse-Rack-Shelf)</span>
        </div>
      </div>
    </div>
  );
}
