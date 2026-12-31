import { useState } from 'react';
import { Check, Coins, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  KILL_EFFECTS,
  POWER_UPS,
  SHOP_SKINS,
  TRAIL_EFFECTS,
  type KillEffectId,
  type PowerUpId,
  type TrailEffectId,
} from '../game/shopCatalog';
import type { CharacterId, GameHudSnapshot } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  open: boolean;
  hud: GameHudSnapshot;
  onBuySkin: (id: CharacterId) => boolean;
  onSelectChar: (id: CharacterId) => void;
  onBuyPowerUp: (id: PowerUpId) => boolean;
  onBuyKillEffect: (id: KillEffectId) => boolean;
  onEquipKillEffect: (id: KillEffectId) => void;
  onBuyTrail: (id: TrailEffectId) => boolean;
  onEquipTrail: (id: TrailEffectId) => void;
  onClose: () => void;
}

type ShopTab = 'skins' | 'powerups' | 'fx';

export function ShopModal({
  open,
  hud,
  onBuySkin,
  onSelectChar,
  onBuyPowerUp,
  onBuyKillEffect,
  onEquipKillEffect,
  onBuyTrail,
  onEquipTrail,
  onClose,
}: Props) {
  const [tab, setTab] = useState<ShopTab>('skins');
  const [toast, setToast] = useState<string | null>(null);

  if (!open) return null;

  const coins = hud.coins ?? 0;
  const ownedSkins = hud.ownedSkins ?? [];
  const ownedKillFx = hud.ownedKillEffects ?? ['default'];
  const ownedTrails = hud.ownedTrails ?? ['default'];
  const powerups = hud.powerups ?? { shield: 0, magnet: 0, triple_jump: 0 };

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 1800);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/75 p-2.5 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cửa Hàng TRAP ZONE"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[90vh] w-[min(96vw,780px)] flex-col gap-3 rounded-3xl p-3.5 text-[#162231] [--card-bg:#fffdf7] sm:p-5"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-[3px] border-[#162231] bg-gradient-to-br from-[#FFE169] to-[#F97316] text-[#162231] shadow-[0_3px_0_#162231]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-none">
                CỬA HÀNG VIP
              </h2>
              <div className="mt-1 inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#FEF08A] px-2.5 py-0.5 font-display text-xs font-extrabold tabular-nums">
                <Coins className="h-3.5 w-3.5 text-[#B45309]" />
                <span>{coins.toLocaleString('vi-VN')} Xu</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa hàng"
            className="toy-btn flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#162231]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toast feedback */}
        {toast && (
          <div className="rounded-xl border-2 border-[#162231] bg-[#4ADE80] px-3 py-1.5 text-center text-xs font-extrabold text-[#162231]">
            {toast}
          </div>
        )}

        {/* 3 Tabs */}
        <div className="grid shrink-0 grid-cols-3 gap-2">
          {(
            [
              { id: 'skins', label: '👑 Nhân vật VIP' },
              { id: 'powerups', label: '🛡️ Vật phẩm hỗ trợ' },
              { id: 'fx', label: '💥 Hiệu ứng & Dấu chân' },
            ] as Array<{ id: ShopTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl border-[2.5px] border-[#162231] px-2 py-2 text-[11px] font-extrabold transition-transform sm:text-sm ${
                tab === t.id
                  ? 'bg-[#FFE169] text-[#162231] shadow-[0_3px_0_#162231]'
                  : 'bg-[#f1f5f9] text-[#475569] hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'skins' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SHOP_SKINS.filter((s) => s.shopSold).map((skin) => {
                const owned = ownedSkins.includes(skin.id);
                const equipped = hud.selectedChar === skin.id;
                const canBuy = coins >= skin.price;
                return (
                  <div
                    key={skin.id}
                    className={`flex items-center gap-3 rounded-2xl border-[2.5px] border-[#162231] p-3 ${
                      equipped ? 'bg-[#FEF9C3]' : 'bg-white'
                    }`}
                  >
                    <div
                      className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-2xl border-2 border-[#162231]/20"
                      style={{
                        background: `radial-gradient(circle, ${skin.auraColor}55, #f8fafc 72%)`,
                      }}
                    >
                      <CharacterAvatar id={skin.id} active={equipped || owned} size={64} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-display text-base font-extrabold leading-tight">
                          {skin.name}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#475569]">
                        {skin.desc}
                      </p>
                      <div className="mt-2">
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChar(skin.id);
                              flash(`Đã trang bị ${skin.name}!`);
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#162231] px-3 py-1 text-xs font-extrabold ${
                              equipped ? 'bg-[#4ADE80]' : 'bg-[#E2E8F0] hover:bg-[#4ADE80]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{equipped ? 'Đang dùng' : 'Trang bị'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (onBuySkin(skin.id)) flash(`Mua thành công ${skin.name}!`);
                              else flash('Chưa đủ Xu rồi — cày thêm Xu nhé!');
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#162231] px-3 py-1 text-xs font-extrabold shadow-[0_2px_0_#162231] ${
                              canBuy
                                ? 'bg-[#FFE169] hover:bg-[#FDE047]'
                                : 'bg-[#CBD5E1] text-[#475569]'
                            }`}
                          >
                            <Coins className="h-3.5 w-3.5 text-[#B45309]" />
                            <span>{skin.price} Xu</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Exclusive showcase card hinting Gacha/Event skins */}
              <div className="col-span-full rounded-2xl border-2 border-dashed border-[#A855F7] bg-[#FAF5FF] p-3 text-center text-xs font-bold text-[#6B21A8]">
                <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#A855F7]" />
                Gà Vàng Hoàng Kim &amp; Siêu Xe Vũ Trụ chỉ rơi từ <strong>Vòng Quay Nhân Phẩm</strong> · Rồng Lửa Lễ Hội nhận miễn phí ở <strong>Điểm Danh Ngày 7</strong>!
              </div>
            </div>
          )}

          {tab === 'powerups' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {POWER_UPS.map((pu) => {
                const count = powerups[pu.id] ?? 0;
                const canBuy = coins >= pu.price;
                return (
                  <div
                    key={pu.id}
                    className="flex flex-col items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#162231] bg-white p-3.5 text-center"
                  >
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-2xl border-[2.5px] border-[#162231] text-4xl shadow-[0_3px_0_#162231]"
                      style={{ backgroundColor: `${pu.accent}33` }}
                    >
                      {pu.emoji}
                    </div>
                    <div>
                      <div className="font-display text-base font-extrabold leading-tight">
                        {pu.name}
                      </div>
                      <p className="mt-1 text-[11px] font-semibold leading-snug text-[#475569]">
                        {pu.desc}
                      </p>
                      <div className="mt-1.5 inline-block rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0369A1]">
                        Đang có: {count}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onBuyPowerUp(pu.id)) flash(`Đã mua +1 ${pu.name}!`);
                        else flash('Chưa đủ Xu rồi — nhặt thêm Xu trong màn nhé!');
                      }}
                      className={`mt-1 flex w-full items-center justify-center gap-1 rounded-xl border-2 border-[#162231] py-2 text-xs font-extrabold shadow-[0_2px_0_#162231] ${
                        canBuy ? 'bg-[#FFE169] hover:bg-[#FDE047]' : 'bg-[#CBD5E1] text-[#475569]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5 text-[#B45309]" />
                      <span>Mua · {pu.price} Xu</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'fx' && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="mb-2 font-display text-base font-extrabold text-[#162231]">
                  💥 Hiệu ứng nổ khi bay màu
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {KILL_EFFECTS.map((fx) => {
                    const owned = ownedKillFx.includes(fx.id);
                    const equipped = hud.equippedKillEffect === fx.id;
                    return (
                      <div
                        key={fx.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#162231] p-2.5 ${
                          equipped ? 'bg-[#FEF9C3]' : 'bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#162231]/20 bg-[#f8fafc] text-2xl">
                            {fx.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-extrabold">{fx.name}</div>
                            <div className="truncate text-[10px] font-semibold text-[#475569]">
                              {fx.desc}
                            </div>
                          </div>
                        </div>
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquipKillEffect(fx.id);
                              flash(`Đã bật ${fx.name}!`);
                            }}
                            className={`shrink-0 rounded-lg border-2 border-[#162231] px-2.5 py-1 text-[11px] font-extrabold ${
                              equipped ? 'bg-[#4ADE80]' : 'bg-[#E2E8F0] hover:bg-[#4ADE80]'
                            }`}
                          >
                            {equipped ? 'Đang dùng' : 'Dùng'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (onBuyKillEffect(fx.id)) flash(`Đã mua ${fx.name}!`);
                              else flash('Chưa đủ Xu!');
                            }}
                            className={`shrink-0 rounded-lg border-2 border-[#162231] px-2.5 py-1 text-[11px] font-extrabold ${
                              coins >= fx.price ? 'bg-[#FFE169]' : 'bg-[#CBD5E1] text-[#475569]'
                            }`}
                          >
                            {fx.price} Xu
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2 font-display text-base font-extrabold text-[#162231]">
                  🌈 Dấu chân / Vệt chạy
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TRAIL_EFFECTS.map((tr) => {
                    const owned = ownedTrails.includes(tr.id);
                    const equipped = hud.equippedTrail === tr.id;
                    return (
                      <div
                        key={tr.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#162231] p-2.5 ${
                          equipped ? 'bg-[#FEF9C3]' : 'bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#162231]/20 text-2xl"
                            style={{ backgroundColor: `${tr.color}33` }}
                          >
                            {tr.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-extrabold">{tr.name}</div>
                            <div className="truncate text-[10px] font-semibold text-[#475569]">
                              {tr.desc}
                            </div>
                          </div>
                        </div>
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquipTrail(tr.id);
                              flash(`Đã bật ${tr.name}!`);
                            }}
                            className={`shrink-0 rounded-lg border-2 border-[#162231] px-2.5 py-1 text-[11px] font-extrabold ${
                              equipped ? 'bg-[#4ADE80]' : 'bg-[#E2E8F0] hover:bg-[#4ADE80]'
                            }`}
                          >
                            {equipped ? 'Đang dùng' : 'Dùng'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (onBuyTrail(tr.id)) flash(`Đã mua ${tr.name}!`);
                              else flash('Chưa đủ Xu!');
                            }}
                            className={`shrink-0 rounded-lg border-2 border-[#162231] px-2.5 py-1 text-[11px] font-extrabold ${
                              coins >= tr.price ? 'bg-[#FFE169]' : 'bg-[#CBD5E1] text-[#475569]'
                            }`}
                          >
                            {tr.price} Xu
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
