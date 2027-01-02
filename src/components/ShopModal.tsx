import { useMemo, useState } from 'react';
import { ArrowRightLeft, Check, Coins, Gem, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  getPet3DDef,
  PET_3D_CATALOG,
  PET_RARITY_LABELS,
  type PetCharacterId,
  type PetSpecies,
} from '../game/pet3dCatalog';
import type { PetAnimMode } from '../game/pet3dModels';
import { getPetPortraitStyle } from '../game/petSpriteFallback';
import {
  DIAMOND_EXCHANGE_AMOUNT,
  DIAMOND_EXCHANGE_COINS,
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
import { Pet3DPreviewCanvas } from './Pet3DPreviewCanvas';

interface Props {
  open: boolean;
  hud: GameHudSnapshot;
  onBuySkin: (id: CharacterId) => boolean;
  onBuyPet3D: (id: PetCharacterId) => boolean;
  onExchangeDiamonds: (packs: number) => { ok: boolean; gained?: number; reason?: string };
  onSelectChar: (id: CharacterId) => void;
  onBuyPowerUp: (id: PowerUpId) => boolean;
  onBuyKillEffect: (id: KillEffectId) => boolean;
  onEquipKillEffect: (id: KillEffectId) => void;
  onBuyTrail: (id: TrailEffectId) => boolean;
  onEquipTrail: (id: TrailEffectId) => void;
  onClose: () => void;
}

type ShopTab = 'skins' | 'pets3d' | 'powerups' | 'fx';
type PetFilter = 'all' | PetSpecies;

export function ShopModal({
  open,
  hud,
  onBuySkin,
  onBuyPet3D,
  onExchangeDiamonds,
  onSelectChar,
  onBuyPowerUp,
  onBuyKillEffect,
  onEquipKillEffect,
  onBuyTrail,
  onEquipTrail,
  onClose,
}: Props) {
  const [tab, setTab] = useState<ShopTab>('skins');
  const [petFilter, setPetFilter] = useState<PetFilter>('all');
  const [selectedPetId, setSelectedPetId] = useState<PetCharacterId>(PET_3D_CATALOG[0].id);
  const [petAnimMode, setPetAnimMode] = useState<PetAnimMode>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const filteredPets = useMemo(() => {
    if (petFilter === 'all') return PET_3D_CATALOG;
    return PET_3D_CATALOG.filter((p) => p.species === petFilter);
  }, [petFilter]);

  if (!open) return null;

  const coins = hud.coins ?? 0;
  const diamonds = hud.diamonds ?? 0;
  const ownedSkins = hud.ownedSkins ?? [];
  const ownedKillFx = hud.ownedKillEffects ?? ['default'];
  const ownedTrails = hud.ownedTrails ?? ['default'];
  const powerups = hud.powerups ?? { shield: 0, magnet: 0, triple_jump: 0 };
  const featuredPet = getPet3DDef(selectedPetId) ?? PET_3D_CATALOG[0];
  const featuredOwned = ownedSkins.includes(featuredPet.id);
  const featuredEquipped = hud.selectedChar === featuredPet.id;
  const featuredCanBuy = diamonds >= featuredPet.diamondPrice;
  const featuredRarity = PET_RARITY_LABELS[featuredPet.rarity];

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2000);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d1a]/82 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cửa Hàng TRAP ZONE"
        onClick={(e) => e.stopPropagation()}
        className="rgb-led-card relative flex max-h-[92vh] w-[min(97vw,860px)] flex-col gap-3 rounded-3xl p-3.5 text-[#162231] [--card-bg:#fffdf7] sm:p-5"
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
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#FEF08A] px-2.5 py-0.5 font-display text-xs font-extrabold tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-[#B45309]" />
                  <span>{coins.toLocaleString('vi-VN')} Xu</span>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#162231] bg-[#CFFAFE] px-2.5 py-0.5 font-display text-xs font-extrabold tabular-nums text-[#0C4A6E]">
                  <Gem className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>{diamonds.toLocaleString('vi-VN')} Kim Cương</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa hàng"
            className="rgb-led-btn flex h-10 w-10 items-center justify-center rounded-xl text-[#162231] transition-transform active:translate-y-[2px] [--btn-bg:#ffffff]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toast feedback */}
        {toast && (
          <div className="rgb-led-card rounded-xl px-3 py-1.5 text-center text-xs font-extrabold text-[#162231] [--card-bg:#4ADE80]">
            {toast}
          </div>
        )}

        {/* 4 Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              { id: 'skins', label: '👑 Nhân vật VIP' },
              { id: 'pets3d', label: '💎 Thú Cưng 3D VIP' },
              { id: 'powerups', label: '🛡️ Vật phẩm hỗ trợ' },
              { id: 'fx', label: '💥 Hiệu ứng & Dấu' },
            ] as Array<{ id: ShopTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                ['--btn-bg' as string]:
                  tab === t.id ? (t.id === 'pets3d' ? '#67E8F9' : '#FFE169') : '#f1f5f9',
              }}
              className={`rgb-led-btn rounded-xl px-2 py-2 text-[11px] font-extrabold transition-transform active:translate-y-[2px] sm:text-xs ${
                tab === t.id ? 'text-[#162231]' : 'text-[#334155]'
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
                    style={{
                      ['--card-bg' as string]: equipped
                        ? '#FEF9C3'
                        : skin.id === 'emerald_poop'
                          ? '#ECFDF5'
                          : '#ffffff',
                    }}
                    className="rgb-led-card flex items-center gap-3 rounded-2xl p-3"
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
                            style={{ ['--btn-bg' as string]: equipped ? '#4ADE80' : '#E2E8F0' }}
                            className="rgb-led-btn inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-extrabold text-[#162231]"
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
                            style={{ ['--btn-bg' as string]: canBuy ? '#FFE169' : '#CBD5E1' }}
                            className={`rgb-led-btn inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-extrabold ${
                              canBuy ? 'text-[#162231]' : 'text-[#475569]'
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
              <div className="rgb-led-card col-span-full rounded-2xl p-3 text-center text-xs font-bold text-[#6B21A8] [--card-bg:#FAF5FF]">
                <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#A855F7]" />
                Gà Vàng Hoàng Kim &amp; Siêu Xe Vũ Trụ chỉ rơi từ <strong>Vòng Quay Nhân Phẩm</strong> · Rồng Lửa Lễ Hội nhận miễn phí ở <strong>Điểm Danh Ngày 7</strong>!
              </div>
            </div>
          )}

          {tab === 'pets3d' && (
            <div className="flex flex-col gap-3">
              {/* Featured Single-Renderer 3D Live Turntable Pedestal */}
              <div className="rgb-led-card grid grid-cols-1 gap-3 rounded-2xl p-3 text-white [--card-bg:#0F172A] sm:grid-cols-[268px_1fr] sm:p-4">
                <div className="relative h-[228px] w-full overflow-hidden rounded-2xl border-2 border-[#cbd5e1] bg-[radial-gradient(circle_at_50%_30%,#f8fafc_0%,#e2e8f0_58%,#cbd5e1_100%)] sm:h-[244px]">
                  <Pet3DPreviewCanvas
                    petId={featuredPet.id}
                    animMode={petAnimMode}
                    className="h-full w-full"
                  />
                  <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-[#0F172A]/75 px-2 py-0.5 text-[10px] font-bold text-[#F8FAFC]">
                    Kéo để xoay 360°
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-lg border border-white/25 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white"
                        style={{ backgroundColor: featuredRarity.color }}
                      >
                        {featuredRarity.label}
                      </span>
                      <span className="text-[11px] font-bold text-[#94A3B8]">
                        {featuredPet.species === 'dog' ? '🐶 Chó 3D có xương' : '🐱 Mèo 3D có xương'}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-extrabold leading-tight text-[#F8FAFC]">
                      {featuredPet.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[#CBD5E1]">
                      {featuredPet.desc}
                    </p>
                  </div>

                  {/* Pose / Gait preview controls */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { mode: 'idle', label: 'Đứng' },
                        { mode: 'run', label: 'Chạy' },
                        { mode: 'jump', label: 'Nhảy' },
                      ] as Array<{ mode: PetAnimMode; label: string }>
                    ).map((b) => (
                      <button
                        key={b.mode}
                        type="button"
                        onClick={() => setPetAnimMode(b.mode)}
                        style={{
                          ['--btn-bg' as string]: petAnimMode === b.mode ? '#38BDF8' : '#1E293B',
                        }}
                        className={`rgb-led-btn rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                          petAnimMode === b.mode ? 'text-[#082F49]' : 'text-[#E2E8F0]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {/* Primary Action */}
                  <div className="flex flex-wrap items-center gap-2">
                    {featuredOwned ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChar(featuredPet.id);
                          flash(`Đã trang bị ${featuredPet.name}!`);
                        }}
                        style={{
                          ['--btn-bg' as string]: featuredEquipped ? '#4ADE80' : '#E2E8F0',
                        }}
                        className="rgb-led-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 font-display text-sm font-extrabold text-[#162231]"
                      >
                        <Check className="h-4 w-4" />
                        <span>{featuredEquipped ? 'Đang đồng hành' : 'Trang bị ngay'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (onBuyPet3D(featuredPet.id)) {
                            flash(`🎉 Đã sở hữu ${featuredPet.name} 3D!`);
                          } else {
                            flash(`Chưa đủ Kim Cương! Cần ${featuredPet.diamondPrice.toLocaleString('vi-VN')} Kim Cương.`);
                          }
                        }}
                        style={{
                          ['--btn-bg' as string]: featuredCanBuy ? '#22D3EE' : '#475569',
                        }}
                        className={`rgb-led-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 font-display text-sm font-extrabold ${
                          featuredCanBuy ? 'text-[#083344]' : 'text-[#CBD5E1]'
                        }`}
                      >
                        <Gem className="h-4 w-4" />
                        <span>Mở khóa · {featuredPet.diamondPrice.toLocaleString('vi-VN')} 💎</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Xu → Kim Cương Exchange Desk */}
              <div className="rgb-led-card flex flex-col gap-2 rounded-2xl p-3 [--card-bg:#ECFEFF] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0891B2] bg-[#CFFAFE] text-[#0E7490]">
                    <ArrowRightLeft className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-display text-sm font-extrabold text-[#0C4A6E]">
                      Đổi Xu sang Kim Cương
                    </div>
                    <div className="text-[11px] font-bold text-[#0E7490]">
                      Tỷ giá: {DIAMOND_EXCHANGE_COINS.toLocaleString('vi-VN')} Xu = {DIAMOND_EXCHANGE_AMOUNT} 💎
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[1, 5, 10].map((packs) => {
                    const cost = DIAMOND_EXCHANGE_COINS * packs;
                    const gain = DIAMOND_EXCHANGE_AMOUNT * packs;
                    const ok = coins >= cost;
                    return (
                      <button
                        key={packs}
                        type="button"
                        onClick={() => {
                          const res = onExchangeDiamonds(packs);
                          if (res.ok) {
                            flash(`Đã đổi ${cost.toLocaleString('vi-VN')} Xu → +${res.gained} Kim Cương!`);
                          } else {
                            flash(res.reason ?? 'Chưa đủ Xu!');
                          }
                        }}
                        style={{ ['--btn-bg' as string]: ok ? '#67E8F9' : '#CBD5E1' }}
                        className={`rgb-led-btn rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold tabular-nums ${
                          ok ? 'text-[#083344]' : 'text-[#475569]'
                        }`}
                      >
                        {(cost / 1000).toLocaleString('vi-VN')}k Xu → +{gain} 💎
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'all', label: `Tất cả (${PET_3D_CATALOG.length})` },
                    { id: 'dog', label: '🐶 11 Giống Chó' },
                    { id: 'cat', label: '🐱 11 Giống Mèo' },
                  ] as Array<{ id: PetFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPetFilter(f.id)}
                    style={{ ['--btn-bg' as string]: petFilter === f.id ? '#FFE169' : '#f1f5f9' }}
                    className={`rgb-led-btn rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                      petFilter === f.id ? 'text-[#162231]' : 'text-[#475569]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* 22-Pet Cropped Portrait Grid */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {filteredPets.map((pet) => {
                  const isSelected = pet.id === featuredPet.id;
                  const owned = ownedSkins.includes(pet.id);
                  const equipped = hud.selectedChar === pet.id;
                  const rarityMeta = PET_RARITY_LABELS[pet.rarity];
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setSelectedPetId(pet.id)}
                      style={{
                        ['--card-bg' as string]: equipped
                          ? '#DCFCE7'
                          : isSelected
                            ? '#E0F2FE'
                            : '#0F172A',
                      }}
                      className={`rgb-led-card flex flex-col items-center gap-1.5 rounded-2xl p-2 text-center transition-transform active:scale-[0.98] ${
                        isSelected ? 'ring-2 ring-[#38BDF8]' : ''
                      }`}
                    >
                      <div className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-xl bg-black">
                        <div
                          className="h-20 w-20 bg-no-repeat"
                          style={getPetPortraitStyle(pet.id)}
                        />
                        <span
                          className="absolute left-1 top-1 rounded px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                          style={{ backgroundColor: rarityMeta.color }}
                        >
                          {rarityMeta.label}
                        </span>
                        {owned && (
                          <span className="absolute right-1 top-1 rounded bg-[#22C55E] px-1 py-0.5 text-[9px] font-black text-[#052E16]">
                            {equipped ? 'DÙNG' : 'CÓ'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`line-clamp-1 font-display text-xs font-extrabold ${
                          equipped || isSelected ? 'text-[#0F172A]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {pet.name}
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-[11px] font-extrabold tabular-nums ${
                          owned
                            ? 'text-[#16A34A]'
                            : equipped || isSelected
                              ? 'text-[#0284C7]'
                              : 'text-[#67E8F9]'
                        }`}
                      >
                        {owned ? (
                          <span>Đã sở hữu</span>
                        ) : (
                          <>
                            <Gem className="h-3 w-3" />
                            <span>{pet.diamondPrice.toLocaleString('vi-VN')}</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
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
                    className="rgb-led-card flex flex-col items-center justify-between gap-2 rounded-2xl p-3.5 text-center [--card-bg:#ffffff]"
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
                      style={{ ['--btn-bg' as string]: canBuy ? '#FFE169' : '#CBD5E1' }}
                      className={`rgb-led-btn mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold ${
                        canBuy ? 'text-[#162231]' : 'text-[#475569]'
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
                        style={{ ['--card-bg' as string]: equipped ? '#FEF9C3' : '#ffffff' }}
                        className="rgb-led-card flex items-center justify-between gap-2 rounded-2xl p-2.5"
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
                            style={{ ['--btn-bg' as string]: equipped ? '#4ADE80' : '#E2E8F0' }}
                            className="rgb-led-btn shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-[#162231]"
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
                            style={{ ['--btn-bg' as string]: coins >= fx.price ? '#FFE169' : '#CBD5E1' }}
                            className={`rgb-led-btn shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                              coins >= fx.price ? 'text-[#162231]' : 'text-[#475569]'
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
                        style={{ ['--card-bg' as string]: equipped ? '#FEF9C3' : '#ffffff' }}
                        className="rgb-led-card flex items-center justify-between gap-2 rounded-2xl p-2.5"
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
                            style={{ ['--btn-bg' as string]: equipped ? '#4ADE80' : '#E2E8F0' }}
                            className="rgb-led-btn shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-[#162231]"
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
                            style={{ ['--btn-bg' as string]: coins >= tr.price ? '#FFE169' : '#CBD5E1' }}
                            className={`rgb-led-btn shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                              coins >= tr.price ? 'text-[#162231]' : 'text-[#475569]'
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
