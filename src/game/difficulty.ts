import type { LevelDifficulty } from './types';

export const LOCKED_HINT_TAUNT = 'Màn này dễ vl, tự dùng não đi bạn ơi!';

/**
 * Hand-audited difficulty classification for ALL 200 levels based on each trap's
 * actual code mechanics:
 *  - 'easy':    clear reflex / visual jump traps
 *  - 'medium':  timing, chase, or sneaky twist traps
 *  - 'hard':    multi-hazard, speed, gravity combo, or precision traps
 *  - 'extreme': UI-breaking, meta, reverse-logic, invisible-trick, or boss stages
 */
export const LEVEL_DIFFICULTY: Record<number, LevelDifficulty> = {
  // === LEVELS 1-50 ===
  1: 'easy',       // collapse_floor
  2: 'easy',       // surprise_spikes
  3: 'medium',     // runaway_door
  4: 'easy',       // inflate_coin
  5: 'extreme',    // lying_sign (invisible stones over wide spikes)
  6: 'extreme',    // reverse_gravity
  7: 'medium',     // falling_hud
  8: 'extreme',    // flip_world (180 + mirror)
  9: 'medium',     // fake_skip
  10: 'extreme',   // firework_trap (must survive homing fireworks after goal)
  11: 'extreme',   // reverse_exit (real goal behind spawn)
  12: 'extreme',   // fake_lag (punishes button mashing!)
  13: 'medium',    // falling_sky
  14: 'medium',    // evil_clone
  15: 'extreme',   // monster_door (stomp head to win)
  16: 'easy',      // puddle_slip
  17: 'extreme',   // toilet_door (land on lid to win)
  18: 'medium',    // giant_hand
  19: 'easy',      // chili_pepper
  20: 'extreme',   // runaway_jump_btn (UI button flees!)
  21: 'medium',    // barking_dog
  22: 'hard',      // blackout_spikes
  23: 'extreme',   // brick_wall_door (decoy door)
  24: 'medium',    // growing_fat
  25: 'extreme',   // fake_low_battery (fake phone shutdown)
  26: 'easy',      // fart_boost
  27: 'easy',      // banana_peel
  28: 'medium',    // fake_victory_floor
  29: 'easy',      // spring_ceiling
  30: 'easy',      // sleepy_nap
  31: 'medium',    // magnet_spikes
  32: 'medium',    // wind_fan
  33: 'easy',      // tiny_player
  34: 'medium',    // giant_boot
  35: 'hard',      // clone_door
  36: 'medium',    // confetti_anvil
  37: 'easy',      // ice_slide
  38: 'medium',    // tax_collector
  39: 'easy',      // bouncing_goal
  40: 'extreme',   // fake_spikes (counter-intuitive safe foam!)
  41: 'medium',    // quake_floor
  42: 'extreme',   // reverse_controls
  43: 'medium',    // bubble_trap
  44: 'medium',    // mirror_twin_sign
  45: 'easy',      // falling_door
  46: 'easy',      // pizza_trap
  47: 'medium',    // disco_flash
  48: 'medium',    // invisible_wall_bonk
  49: 'extreme',   // cat_laser (must stay low / don't jump!)
  50: 'extreme',   // grand_troll_finale

  // === LEVELS 51-100 ===
  51: 'hard',      // horizontal_gravity
  52: 'extreme',   // time_freeze_step (SUPERHOT logic)
  53: 'easy',      // trampoline_floor
  54: 'medium',    // super_heavy_jump
  55: 'hard',      // moon_zero_g
  56: 'medium',    // rubber_band_leash
  57: 'hard',      // tilt_seesaw_world
  58: 'medium',    // giant_boulder_chase
  59: 'extreme',   // portal_loop_fall (loop twice!)
  60: 'medium',    // stairs_to_hell
  61: 'extreme',   // ghost_phase_shift
  62: 'extreme',   // anti_jump_zone (secret spring bypass!)
  63: 'hard',      // shrinking_world_zoom
  64: 'extreme',   // quantum_platforms (toggle red/blue on jump)
  65: 'medium',    // sideways_rain_push
  66: 'extreme',   // fake_ad_popup (tiny real X)
  67: 'extreme',   // fake_win_modal
  68: 'hard',      // fake_settings_crash (BSOD)
  69: 'extreme',   // ui_slider_bridge (drag UI slider!)
  70: 'extreme',   // fake_captcha_popup (duck quiz)
  71: 'hard',      // hud_cursor_magnet
  72: 'hard',      // fake_mouse_freeze
  73: 'hard',      // fake_update_bar
  74: 'medium',    // reverse_hud_text
  75: 'extreme',   // moving_death_wall (jump over HUD)
  76: 'extreme',   // fake_mute_trap
  77: 'extreme',   // fake_restart_button
  78: 'hard',      // fake_wifi_disconnect
  79: 'extreme',   // typing_password_gate
  80: 'hard',      // credit_roll_trap
  81: 'medium',    // mosquito_slap
  82: 'extreme',   // traffic_light_cop (red light stop!)
  83: 'medium',    // wet_cement_trap
  84: 'medium',    // fake_treasure_chest
  85: 'medium',    // grandma_slipper
  86: 'hard',      // ufo_abduction
  87: 'medium',    // falling_piano
  88: 'medium',    // alarm_clock_bomb
  89: 'hard',      // angry_bee_hive
  90: 'extreme',   // mirage_goal_water
  91: 'medium',    // banana_rain
  92: 'extreme',   // ninja_smoke_swap (door & spawn swap!)
  93: 'hard',      // ghost_camera_zoom
  94: 'medium',    // polite_sign_betray
  95: 'extreme',   // slot_machine_floor (wait for 3 hearts!)
  96: 'extreme',   // tiny_door_giant_player (shrink first!)
  97: 'hard',      // floor_is_lava
  98: 'hard',      // black_hole_goal
  99: 'hard',      // dejavu_speedrun
  100: 'extreme',  // boss_dev_finale

  // === LEVELS 101-150 ===
  101: 'easy',     // trust_relax_flat
  102: 'medium',   // kind_arrow_pit
  103: 'easy',     // free_gold_parade
  104: 'medium',   // calm_bridge_drop
  105: 'extreme',  // sleepy_door_yawn (wait for door to wake!)
  106: 'medium',   // polite_step_tilt
  107: 'medium',   // soft_cloud_floor
  108: 'medium',   // twin_safe_coins
  109: 'easy',     // smooth_speed_carpet
  110: 'medium',   // steady_goal_shrink
  111: 'medium',   // peaceful_sun_drop
  112: 'easy',     // quiet_checkpoint_lie
  113: 'easy',     // healing_heart_bait
  114: 'easy',     // welcome_mat_trip
  115: 'medium',   // gift_box_surprise
  116: 'medium',   // VIP_red_carpet
  117: 'medium',   // friendly_dog_betray
  118: 'easy',     // bonus_coin_magnet
  119: 'easy',     // coffee_turbo_crash
  120: 'medium',   // umbrella_float_trap
  121: 'medium',   // free_elevator_up
  122: 'easy',     // nice_bench_nap
  123: 'easy',     // trophy_decoy_bonk
  124: 'medium',   // congrats_banner_drop
  125: 'hard',     // delayed_gravity_flip
  126: 'hard',     // delayed_mirror_screen
  127: 'extreme',  // delayed_reverse_run
  128: 'medium',   // sneaky_floor_split
  129: 'easy',     // door_steps_aside
  130: 'hard',     // double_jump_steal
  131: 'easy',     // heavy_landing_bounce
  132: 'medium',   // ceiling_drop_quiet
  133: 'easy',     // stealth_ice_patch
  134: 'medium',   // stealth_tiny_scale
  135: 'medium',   // stealth_fat_steps
  136: 'hard',     // fake_lag_late
  137: 'extreme',  // silent_goal_swap (go back left!)
  138: 'hard',     // late_fake_ad
  139: 'hard',     // late_fake_bsod
  140: 'hard',     // late_fake_battery
  141: 'hard',     // late_blackout_giggle
  142: 'hard',     // late_wifi_fake_pit
  143: 'medium',   // silent_hud_drop
  144: 'medium',   // late_fake_skip_bait
  145: 'hard',     // late_mom_text
  146: 'extreme',  // sneaky_runaway_jump
  147: 'extreme',  // sneaky_traffic_red
  148: 'extreme',  // sneaky_door_toilet
  149: 'extreme',  // sneaky_monster_mouth
  150: 'extreme',  // final_twist_150

  // === LEVELS 151-200 ===
  151: 'hard',     // p151_sideways_slingshot
  152: 'hard',     // p152_moon_ceiling_bounce
  153: 'medium',   // p153_lead_boots_drop
  154: 'hard',     // p154_heartbeat_gravity
  155: 'hard',     // p155_blink_stepping_stones
  156: 'medium',   // p156_sky_pillar_rain
  157: 'medium',   // p157_rubber_slingshot_back
  158: 'hard',     // p158_tornado_flip_wind
  159: 'easy',     // p159_secret_spring_ceil
  160: 'medium',   // p160_hyper_trampoline
  161: 'hard',     // p161_superhot_spikes
  162: 'extreme',  // p162_midair_flip_180
  163: 'extreme',  // p163_mirror_brain_melt
  164: 'extreme',  // p164_time_rewind_prank
  165: 'medium',   // p165_turbo_espresso
  166: 'hard',     // p166_strobe_blackout
  167: 'hard',     // p167_quake_tilt_world
  168: 'hard',     // p168_macro_zoom_panic
  169: 'hard',     // p169_pocket_blackhole
  170: 'hard',     // p170_ghost_blink_floor
  171: 'extreme',  // p171_fake_win_bait
  172: 'hard',     // p172_midair_bsod
  173: 'hard',     // p173_fake_wifi_lag
  174: 'medium',   // p174_hud_wall_charge
  175: 'extreme',  // p175_thunder_mute_bait
  176: 'hard',     // p176_annoying_ad_popup
  177: 'extreme',  // p177_duck_captcha_run
  178: 'extreme',  // p178_password_barrier
  179: 'hard',     // p179_update_stuck_99
  180: 'extreme',  // p180_fake_restart_dance
  181: 'medium',   // p181_homing_slipper_storm
  182: 'hard',     // p182_mosquito_ambush
  183: 'hard',     // p183_ufo_abduction_beam
  184: 'medium',   // p184_piano_concert_drop
  185: 'medium',   // p185_alarm_clock_panic
  186: 'hard',     // p186_bee_anti_jump_swarm
  187: 'medium',   // p187_giant_boulder_chase
  188: 'medium',   // p188_bubble_ceiling_trap
  189: 'hard',     // p189_pulsing_lava_floor
  190: 'medium',   // p190_cement_conveyor_hell
  191: 'extreme',  // p191_toilet_monster_combo
  192: 'extreme',  // p192_quantum_bridge_sprint
  193: 'extreme',  // p193_portal_double_loop
  194: 'hard',     // p194_triple_mirage_race
  195: 'extreme',  // finale195_fake_end_credits
  196: 'extreme',  // finale196_gravity_disco
  197: 'extreme',  // finale197_boss_rush_trio
  198: 'extreme',  // finale198_broken_reality
  199: 'extreme',  // finale199_dev_revenge
  200: 'extreme',  // finale200_ultimate_troll_crown
};

export function getLevelDifficulty(levelId: number): LevelDifficulty {
  return LEVEL_DIFFICULTY[levelId] ?? 'easy';
}

export function isHintUnlocked(difficulty: LevelDifficulty): boolean {
  return difficulty === 'extreme';
}

/**
 * Controls the lightbulb button visual state:
 *  - 'locked': non-extreme levels (dimmed + padlock)
 *  - 'glow':   extreme levels right from the start (warm soft golden glow + gentle pulse)
 *  - 'urgent': extreme levels after 7+ deaths (brighter inviting pulse)
 */
export function getHintButtonState(
  difficulty: LevelDifficulty,
  stageDeaths: number
): 'locked' | 'glow' | 'urgent' {
  if (!isHintUnlocked(difficulty)) return 'locked';
  return stageDeaths >= 7 ? 'urgent' : 'glow';
}
