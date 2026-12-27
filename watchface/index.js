/**
 * Fire Rescue • Phoenix — Amazfit Balance (480x480, Zepp OS 3.x Native @zos/* API)
 *
 * 1. Dynamic animated Phoenix centerpiece (12-frame seamless IMG_ANIM loop)
 * 2. Large glowing digital time (HH:MM + :SS) + 15Hz outer-ring Sweep Seconds (TIME_POINTER)
 * 3. Traditional Chinese Date & Weekday (e.g. 12月27日 週日)
 * 4. 4 customizable data zones (WATCHFACE_EDIT_GROUP) — defaults: Battery, Steps, Heart Rate, SpO2
 * 5. Low-OPR Always-On Display (AOD) mode
 */

import {
  createWidget,
  widget,
  prop,
  align,
  text_style,
  show_level,
  edit_type,
  data_type,
  anim_status,
  event
} from '@zos/ui'

import {
  Time,
  Battery,
  Step,
  HeartRate,
  BloodOxygen,
  Calorie,
  Distance,
  Stress,
  Pai,
  Stand,
  Weather
} from '@zos/sensor'

const LVL_NORMAL = show_level.ONLY_NORMAL
const LVL_AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
const LVL_EDIT = show_level.ONLY_EDIT
const ANIM_START = anim_status && anim_status.START !== undefined ? anim_status.START : 3
const ANIM_PAUSE = anim_status && anim_status.PAUSE !== undefined ? anim_status.PAUSE : 2

const BIG_DIGITS = [
  'digits/big_0.png', 'digits/big_1.png', 'digits/big_2.png', 'digits/big_3.png', 'digits/big_4.png',
  'digits/big_5.png', 'digits/big_6.png', 'digits/big_7.png', 'digits/big_8.png', 'digits/big_9.png'
]

const SEC_DIGITS = [
  'digits/sec_0.png', 'digits/sec_1.png', 'digits/sec_2.png', 'digits/sec_3.png', 'digits/sec_4.png',
  'digits/sec_5.png', 'digits/sec_6.png', 'digits/sec_7.png', 'digits/sec_8.png', 'digits/sec_9.png'
]

const AOD_DIGITS = [
  'aod/aod_0.png', 'aod/aod_1.png', 'aod/aod_2.png', 'aod/aod_3.png', 'aod/aod_4.png',
  'aod/aod_5.png', 'aod/aod_6.png', 'aod/aod_7.png', 'aod/aod_8.png', 'aod/aod_9.png'
]

const WEEK_TC = ['一', '二', '三', '四', '五', '六', '日']

function extractNumeric(val) {
  if (val === null || val === undefined) return 0
  if (typeof val === 'number') return isNaN(val) ? 0 : val
  if (typeof val === 'object') {
    if (typeof val.value === 'number') return val.value
    if (typeof val.current === 'number') return val.current
    if (typeof val.last === 'number') return val.last
  }
  const n = Number(val)
  return isNaN(n) ? 0 : n
}

function formatNumberWithCommas(n) {
  const s = String(Math.max(0, Math.round(Number(n) || 0)))
  let out = ''
  let count = 0
  for (let i = s.length - 1; i >= 0; i--) {
    if (count > 0 && count % 3 === 0) out = ',' + out
    out = s[i] + out
    count++
  }
  return out
}

function getOptionalTypes() {
  const candidates = [
    { type: edit_type.BATTERY, preview: 'preview/battery.png' },
    { type: edit_type.STEP, preview: 'preview/step.png' },
    { type: edit_type.HEART, preview: 'preview/heart.png' },
    { type: edit_type.SPO2, preview: 'preview/spo2.png' },
    { type: edit_type.WEATHER, preview: 'preview/weather.png' },
    { type: edit_type.CAL, preview: 'preview/cal.png' },
    { type: edit_type.DISTANCE, preview: 'preview/dist.png' },
    { type: edit_type.STRESS, preview: 'preview/stress.png' },
    { type: edit_type.PAI_DAILY !== undefined ? edit_type.PAI_DAILY : edit_type.PAI, preview: 'preview/pai.png' },
    { type: edit_type.STAND, preview: 'preview/stand.png' }
  ]
  return candidates.filter((c) => c.type !== undefined && c.type !== null)
}

WatchFace({
  onInit() {
    this.sensors = {}
    this.cleanups = []
    this.editGroups = []
    this.slotWidgets = []
    this.phoenixAnim = null
    this.dateTextNormal = null
    this.dateTextAod = null
  },

  initSensors() {
    const makeSafe = (Ctor) => {
      try {
        return typeof Ctor === 'function' ? new Ctor() : null
      } catch (e) {
        return null
      }
    }

    this.sensors.time = makeSafe(Time)
    this.sensors.battery = makeSafe(Battery)
    this.sensors.step = makeSafe(Step)
    this.sensors.heart = makeSafe(HeartRate)
    this.sensors.spo2 = makeSafe(BloodOxygen)
    this.sensors.weather = makeSafe(Weather)
    this.sensors.calorie = makeSafe(Calorie)
    this.sensors.distance = makeSafe(Distance)
    this.sensors.stress = makeSafe(Stress)
    this.sensors.pai = makeSafe(Pai)
    this.sensors.stand = makeSafe(Stand)
  },

  readMetric(selectedType) {
    const s = this.sensors
    const paiType = edit_type.PAI_DAILY !== undefined ? edit_type.PAI_DAILY : edit_type.PAI

    try {
      switch (selectedType) {
        case edit_type.BATTERY: {
          const val = s.battery ? extractNumeric(s.battery.getCurrent()) : 0
          return {
            icon: 'icons/battery.png',
            shortText: `${val}%`,
            fullText: `電量 ${val}%`,
            ratio: Math.max(0, Math.min(1, val / 100)),
            arcColor: 0xff9628
          }
        }
        case edit_type.STEP: {
          const cur = s.step ? extractNumeric(s.step.getCurrent()) : 0
          const target = s.step && typeof s.step.getTarget === 'function'
            ? (extractNumeric(s.step.getTarget()) || 10000)
            : 10000
          return {
            icon: 'icons/step.png',
            shortText: formatNumberWithCommas(cur),
            fullText: `步數 ${formatNumberWithCommas(cur)}`,
            ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
            arcColor: 0xff7d1e
          }
        }
        case edit_type.HEART: {
          let cur = 0
          if (s.heart) {
            cur = typeof s.heart.getCurrent === 'function' ? extractNumeric(s.heart.getCurrent()) : 0
            if (cur <= 0 && typeof s.heart.getLast === 'function') {
              cur = extractNumeric(s.heart.getLast())
            }
          }
          const txt = cur > 0 ? `${cur} BPM` : '-- BPM'
          return {
            icon: 'icons/heart.png',
            shortText: txt,
            fullText: `心率 ${txt}`,
            ratio: cur > 0 ? Math.max(0.08, Math.min(1, (cur - 40) / 140)) : 0,
            arcColor: 0xff5a23
          }
        }
        case edit_type.SPO2: {
          const cur = s.spo2 && typeof s.spo2.getCurrent === 'function'
            ? extractNumeric(s.spo2.getCurrent())
            : 0
          const txt = cur > 0 ? `${cur}%` : '--%'
          return {
            icon: 'icons/spo2.png',
            shortText: `SpO2 ${txt}`,
            fullText: `SpO2 ${txt}`,
            ratio: cur > 0 ? Math.max(0, Math.min(1, cur / 100)) : 0,
            arcColor: 0xff4d36
          }
        }
        case edit_type.WEATHER: {
          let fallbackText = '--°C'
          let ratio = 0.55
          try {
            if (s.weather) {
              const wf = typeof s.weather.getForecast === 'function'
                ? s.weather.getForecast()
                : (typeof s.weather.getForecastWeather === 'function' ? s.weather.getForecastWeather() : null)
              const today = wf && wf.forecastData && wf.forecastData.data && wf.forecastData.data[0]
              if (today && typeof today.high === 'number' && typeof today.low === 'number') {
                const avg = Math.round((today.high + today.low) / 2)
                fallbackText = `${today.low}~${today.high}°`
                ratio = Math.max(0.1, Math.min(1, avg / 40))
              }
            }
          } catch (e) {}
          return {
            icon: 'icons/weather.png',
            shortText: fallbackText,
            fullText: `氣溫 ${fallbackText}`,
            ratio: ratio,
            arcColor: 0xffb43c,
            isWeather: true
          }
        }
        case edit_type.CAL: {
          const cur = s.calorie ? extractNumeric(s.calorie.getCurrent()) : 0
          const target = s.calorie && typeof s.calorie.getTarget === 'function'
            ? (extractNumeric(s.calorie.getTarget()) || 500)
            : 500
          return {
            icon: 'icons/cal.png',
            shortText: `${cur} kcal`,
            fullText: `消耗 ${cur} kcal`,
            ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
            arcColor: 0xff8418
          }
        }
        case edit_type.DISTANCE: {
          const meters = s.distance ? extractNumeric(s.distance.getCurrent()) : 0
          const km = (meters / 1000).toFixed(2)
          return {
            icon: 'icons/dist.png',
            shortText: `${km} km`,
            fullText: `距離 ${km} km`,
            ratio: Math.max(0, Math.min(1, meters / 8000)),
            arcColor: 0xffaa33
          }
        }
        case edit_type.STRESS: {
          const cur = s.stress ? extractNumeric(s.stress.getCurrent()) : 0
          const txt = cur > 0 ? `${cur}` : '--'
          return {
            icon: 'icons/stress.png',
            shortText: `壓力 ${txt}`,
            fullText: `壓力 ${txt}`,
            ratio: Math.max(0, Math.min(1, cur / 100)),
            arcColor: 0xffa030
          }
        }
        case paiType:
        case edit_type.PAI: {
          let cur = 0
          if (s.pai) {
            cur = typeof s.pai.getDaily === 'function' ? extractNumeric(s.pai.getDaily()) : 0
            if (cur <= 0 && typeof s.pai.getTotal === 'function') {
              cur = extractNumeric(s.pai.getTotal())
            }
          }
          return {
            icon: 'icons/pai.png',
            shortText: `PAI ${cur}`,
            fullText: `PAI ${cur}`,
            ratio: Math.max(0, Math.min(1, cur / 100)),
            arcColor: 0xffc040
          }
        }
        case edit_type.STAND: {
          const cur = s.stand ? extractNumeric(s.stand.getCurrent()) : 0
          const target = s.stand && typeof s.stand.getTarget === 'function'
            ? (extractNumeric(s.stand.getTarget()) || 12)
            : 12
          return {
            icon: 'icons/stand.png',
            shortText: `${cur}/${target}h`,
            fullText: `站立 ${cur}/${target}h`,
            ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
            arcColor: 0xff9a3c
          }
        }
        default: {
          const val = s.battery ? extractNumeric(s.battery.getCurrent()) : 0
          return {
            icon: 'icons/battery.png',
            shortText: `${val}%`,
            fullText: `電量 ${val}%`,
            ratio: Math.max(0, Math.min(1, val / 100)),
            arcColor: 0xff9628
          }
        }
      }
    } catch (e) {
      return {
        icon: 'icons/battery.png',
        shortText: '--',
        fullText: '--',
        ratio: 0,
        arcColor: 0xff9628
      }
    }
  },

  updateDate() {
    try {
      const t = this.sensors.time
      if (!t) return
      const month = typeof t.getMonth === 'function' ? t.getMonth() : 1
      const day = typeof t.getDate === 'function' ? t.getDate() : 1
      const w = typeof t.getDay === 'function' ? t.getDay() : 1
      const weekIdx = Math.max(0, Math.min(6, w - 1))
      const label = `${month}月${day}日 週${WEEK_TC[weekIdx]}`

      if (this.dateTextNormal) {
        this.dateTextNormal.setProperty(prop.TEXT, label)
      }
      if (this.dateTextAod) {
        this.dateTextAod.setProperty(prop.TEXT, label)
      }
    } catch (e) {}
  },

  updateAllSlots() {
    for (let i = 0; i < this.slotWidgets.length; i++) {
      try {
        const slot = this.slotWidgets[i]
        const currentType = slot.editGroup.getProperty(prop.CURRENT_TYPE) || slot.defaultType
        const data = this.readMetric(currentType)

        slot.iconWidget.setProperty(prop.MORE, {
          x: slot.iconX,
          y: slot.iconY,
          w: 26,
          h: 26,
          src: data.icon
        })

        const useBoundWeather = Boolean(data.isWeather && slot.weatherTextWidget)
        if (slot.weatherTextWidget) {
          try {
            slot.weatherTextWidget.setProperty(prop.VISIBLE, useBoundWeather)
            slot.textWidget.setProperty(prop.VISIBLE, !useBoundWeather)
          } catch (e) {}
        }
        if (!useBoundWeather) {
          slot.textWidget.setProperty(prop.TEXT, slot.useFullText ? data.fullText : data.shortText)
        }

        if (slot.arcWidget && slot.arcCfg) {
          const level = Math.max(0, Math.min(100, Math.round(data.ratio * 100)))
          slot.arcWidget.setProperty(prop.MORE, {
            center_x: 240,
            center_y: 240,
            radius: 204,
            start_angle: slot.arcCfg.start,
            end_angle: slot.arcCfg.end,
            line_width: 8,
            corner_flag: 0,
            color: data.arcColor,
            level: level
          })
        }
      } catch (e) {}
    }
  },

  buildEditableSlots() {
    const optionalTypes = getOptionalTypes()

    const slotDefs = [
      // Slot 1: Top-Right (Default: Battery + top-right arc)
      {
        edit_id: 101,
        defaultType: edit_type.BATTERY,
        box: { x: 294, y: 58, w: 124, h: 62 },
        selImg: 'editor/slot_top_sel.png',
        unselImg: 'editor/slot_top_unsel.png',
        tipsOffset: { x: -16, y: 66 },
        iconX: 314,
        iconY: 76,
        textCfg: { x: 342, y: 74, w: 72, h: 28, size: 17, alignH: align.LEFT, color: 0xffdc9b },
        useFullText: false,
        arcCfg: { start: 14, end: 62 }
      },
      // Slot 2: Bottom-Left (Default: Steps + bottom-left arc)
      {
        edit_id: 102,
        defaultType: edit_type.STEP,
        box: { x: 62, y: 278, w: 118, h: 76 },
        selImg: 'editor/slot_side_sel.png',
        unselImg: 'editor/slot_side_unsel.png',
        tipsOffset: { x: -10, y: -38 },
        iconX: 108,
        iconY: 284,
        textCfg: { x: 64, y: 314, w: 114, h: 30, size: 20, alignH: align.CENTER_H, color: 0xffdca5 },
        useFullText: false,
        arcCfg: { start: 252, end: 208 }
      },
      // Slot 3: Bottom-Right (Default: Heart Rate + bottom-right arc)
      {
        edit_id: 103,
        defaultType: edit_type.HEART,
        box: { x: 300, y: 278, w: 118, h: 76 },
        selImg: 'editor/slot_side_sel.png',
        unselImg: 'editor/slot_side_unsel.png',
        tipsOffset: { x: -28, y: -38 },
        iconX: 346,
        iconY: 284,
        textCfg: { x: 302, y: 314, w: 114, h: 30, size: 20, alignH: align.CENTER_H, color: 0xffcd9b },
        useFullText: false,
        arcCfg: { start: 108, end: 152 }
      },
      // Slot 4: Bottom-Center (Default: SpO2)
      {
        edit_id: 104,
        defaultType: edit_type.SPO2,
        box: { x: 157, y: 375, w: 166, h: 44 },
        selImg: 'editor/slot_bot_sel.png',
        unselImg: 'editor/slot_bot_unsel.png',
        tipsOffset: { x: 5, y: -38 },
        iconX: 162,
        iconY: 384,
        textCfg: { x: 190, y: 381, w: 132, h: 32, size: 20, alignH: align.LEFT, color: 0xffc391 },
        useFullText: true,
        arcCfg: null
      }
    ]

    for (let i = 0; i < slotDefs.length; i++) {
      const def = slotDefs[i]

      const editGroup = createWidget(widget.WATCHFACE_EDIT_GROUP, {
        edit_id: def.edit_id,
        x: def.box.x,
        y: def.box.y,
        w: def.box.w,
        h: def.box.h,
        select_image: def.selImg,
        un_select_image: def.unselImg,
        default_type: def.defaultType,
        optional_types: optionalTypes,
        count: optionalTypes.length,
        tips_BG: 'editor/tips_bg.png',
        tips_x: def.tipsOffset.x,
        tips_y: def.tipsOffset.y,
        tips_width: 156,
        tips_margin: 6
      })

      let arcWidget = null
      if (def.arcCfg) {
        arcWidget = createWidget(widget.ARC_PROGRESS, {
          center_x: 240,
          center_y: 240,
          radius: 204,
          start_angle: def.arcCfg.start,
          end_angle: def.arcCfg.end,
          line_width: 8,
          corner_flag: 0,
          color: 0xff9628,
          level: 0,
          show_level: LVL_NORMAL
        })
      }

      const iconWidget = createWidget(widget.IMG, {
        x: def.iconX,
        y: def.iconY,
        w: 26,
        h: 26,
        src: 'icons/battery.png',
        show_level: LVL_NORMAL
      })

      const textWidget = createWidget(widget.TEXT, {
        x: def.textCfg.x,
        y: def.textCfg.y,
        w: def.textCfg.w,
        h: def.textCfg.h,
        color: def.textCfg.color,
        text_size: def.textCfg.size,
        align_h: def.textCfg.alignH,
        align_v: align.CENTER_V,
        text_style: text_style.NONE,
        text: '--',
        show_level: LVL_NORMAL
      })

      let weatherTextWidget = null
      try {
        if (widget.TEXT_FONT !== undefined && data_type && data_type.WEATHER_CURRENT !== undefined) {
          weatherTextWidget = createWidget(widget.TEXT_FONT, {
            x: def.textCfg.x,
            y: def.textCfg.y,
            w: def.textCfg.w,
            h: def.textCfg.h,
            color: def.textCfg.color,
            text_size: def.textCfg.size,
            align_h: def.textCfg.alignH,
            align_v: align.CENTER_V,
            type: data_type.WEATHER_CURRENT,
            unit_string: '°',
            invalid_text: '--°',
            show_level: LVL_NORMAL
          })
          weatherTextWidget.setProperty(prop.VISIBLE, false)
        }
      } catch (e) {
        weatherTextWidget = null
      }

      this.editGroups.push(editGroup)
      this.slotWidgets.push({
        editGroup,
        defaultType: def.defaultType,
        arcWidget,
        arcCfg: def.arcCfg,
        iconWidget,
        iconX: def.iconX,
        iconY: def.iconY,
        textWidget,
        weatherTextWidget,
        useFullText: def.useFullText
      })
    }

    createWidget(widget.WATCHFACE_EDIT_MASK, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'editor/mask100.png',
      show_level: LVL_EDIT
    })

    createWidget(widget.WATCHFACE_EDIT_FG_MASK, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'editor/mask70.png',
      show_level: LVL_EDIT
    })
  },

  registerListeners() {
    const bind = (sensorObj, onMethod, offMethod, handler) => {
      if (!sensorObj || typeof sensorObj[onMethod] !== 'function') return
      try {
        sensorObj[onMethod](handler)
        if (typeof sensorObj[offMethod] === 'function') {
          this.cleanups.push(() => {
            try {
              sensorObj[offMethod](handler)
            } catch (e) {}
          })
        }
      } catch (e) {}
    }

    const refreshSlots = () => this.updateAllSlots()
    const refreshAll = () => {
      this.updateDate()
      this.updateAllSlots()
    }

    bind(this.sensors.time, 'onPerMinute', 'offPerMinute', refreshAll)
    bind(this.sensors.time, 'onPerDay', 'offPerDay', () => this.updateDate())
    bind(this.sensors.battery, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.step, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.heart, 'onCurrentChange', 'offCurrentChange', refreshSlots)
    bind(this.sensors.heart, 'onLastChange', 'offLastChange', refreshSlots)
    bind(this.sensors.spo2, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.calorie, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.distance, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.stress, 'onChange', 'offChange', refreshSlots)
    bind(this.sensors.stand, 'onChange', 'offChange', refreshSlots)
  },

  build() {
    this.initSensors()

    // 1. Pre-rendered Static Background (NORMAL only; AOD stays pure #000000)
    createWidget(widget.IMG, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'bg.png',
      show_level: LVL_NORMAL
    })

    // 2. Enlarged Dynamic Fire Rescue Phoenix (356x244, continuous 8 FPS infinite loop while screen is on)
    this.phoenixAnim = createWidget(widget.IMG_ANIM, {
      x: 62,
      y: 156,
      w: 356,
      h: 244,
      anim_path: 'anim',
      anim_prefix: 'phoenix',
      anim_ext: 'png',
      anim_fps: 8,
      anim_size: 12,
      repeat_count: 0,
      anim_repeat: true,
      anim_status: ANIM_START,
      display_on_restart: true,
      default_frame_index: 0,
      show_level: LVL_NORMAL
    })

    // Top-center subtle battery badge
    createWidget(widget.IMG, {
      x: 226,
      y: 40,
      w: 28,
      h: 14,
      src: 'icons/bat_top.png',
      show_level: LVL_NORMAL
    })

    // 3. Traditional Chinese Date & Weekday (e.g. 12月27日 週日)
    this.dateTextNormal = createWidget(widget.TEXT, {
      x: 110,
      y: 66,
      w: 260,
      h: 32,
      color: 0xffd696,
      text_size: 22,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text_style: text_style.NONE,
      text: '',
      show_level: LVL_NORMAL
    })

    this.dateTextAod = createWidget(widget.TEXT, {
      x: 110,
      y: 66,
      w: 260,
      h: 32,
      color: 0xc88038,
      text_size: 22,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text_style: text_style.NONE,
      text: '',
      show_level: LVL_AOD
    })

    // 4. Large Bold Digital Time (HH:MM) — Normal Mode
    createWidget(widget.IMG_TIME, {
      hour_zero: 1,
      hour_startX: 112,
      hour_startY: 102,
      hour_array: BIG_DIGITS,
      hour_space: 0,
      hour_unit_sc: 'digits/big_colon.png',
      hour_unit_tc: 'digits/big_colon.png',
      hour_unit_en: 'digits/big_colon.png',
      minute_zero: 1,
      minute_follow: 1,
      minute_array: BIG_DIGITS,
      minute_space: 0,
      show_level: LVL_NORMAL
    })

    // Digital Seconds Colon + :SS — Normal Mode
    createWidget(widget.IMG, {
      x: 308,
      y: 132,
      w: 12,
      h: 38,
      src: 'digits/sec_colon.png',
      show_level: LVL_NORMAL
    })

    createWidget(widget.IMG_TIME, {
      second_zero: 1,
      second_startX: 320,
      second_startY: 132,
      second_array: SEC_DIGITS,
      second_space: 0,
      show_level: LVL_NORMAL
    })

    // AOD Digital Time (HH:MM only, no seconds, low-OPR outlined amber)
    createWidget(widget.IMG_TIME, {
      hour_zero: 1,
      hour_startX: 143,
      hour_startY: 184,
      hour_array: AOD_DIGITS,
      hour_space: 0,
      hour_unit_sc: 'aod/aod_colon.png',
      hour_unit_tc: 'aod/aod_colon.png',
      hour_unit_en: 'aod/aod_colon.png',
      minute_zero: 1,
      minute_follow: 1,
      minute_array: AOD_DIGITS,
      minute_space: 0,
      show_level: LVL_AOD
    })

    // 5. Outer-Ring Sweep Seconds Comet (10 Hz power-balanced smooth sweep, NORMAL only)
    createWidget(widget.TIME_POINTER, {
      second_path: 'hands/sweep_sec.png',
      second_centerX: 240,
      second_centerY: 240,
      second_posX: 110,
      second_posY: 240,
      fresh_frequency: 10,
      show_level: LVL_NORMAL
    })

    // 6. Four Editable Data Zones
    this.buildEditableSlots()

    // Initial render
    this.updateDate()
    this.updateAllSlots()
    this.registerListeners()

    // 7. Lifecycle Delegate — refresh edits & manage animation power state
    createWidget(widget.WIDGET_DELEGATE, {
      resume_call: () => {
        this.updateDate()
        this.updateAllSlots()
        if (this.phoenixAnim) {
          try {
            this.phoenixAnim.setProperty(prop.ANIM_STATUS, ANIM_START)
          } catch (e) {}
        }
      },
      pause_call: () => {
        if (this.phoenixAnim) {
          try {
            this.phoenixAnim.setProperty(prop.ANIM_STATUS, ANIM_PAUSE)
          } catch (e) {}
        }
      }
    })
  },

  onDestroy() {
    for (let i = 0; i < this.cleanups.length; i++) {
      this.cleanups[i]()
    }
    this.cleanups = []
  }
})
