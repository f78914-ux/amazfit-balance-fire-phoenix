/**
 * Fire Rescue • Phoenix — Amazfit Balance (480x480, Zepp OS 3.x)
 *
 * Features:
 * 1. Dynamic animated Phoenix centerpiece (12-frame seamless IMG_ANIM loop)
 * 2. Large high-contrast digital time (HH:MM + :SS) + outer-ring Sweep Seconds (15Hz TIME_POINTER)
 * 3. Traditional Chinese Date + Weekday (e.g. 12月27日 週日)
 * 4. 4 customizable data zones via WATCHFACE_EDIT_GROUP (defaults: Battery, Steps, Heart Rate, SpO2)
 * 5. Low-OPR Always-On Display (AOD) mode
 */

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
  const et = hmUI.edit_type
  return [
    { type: et.BATTERY, preview: 'preview/battery.png' },
    { type: et.STEP, preview: 'preview/step.png' },
    { type: et.HEART, preview: 'preview/heart.png' },
    { type: et.SPO2, preview: 'preview/spo2.png' },
    { type: et.CAL, preview: 'preview/cal.png' },
    { type: et.DISTANCE, preview: 'preview/dist.png' },
    { type: et.STRESS, preview: 'preview/stress.png' },
    { type: et.PAI_DAILY, preview: 'preview/pai.png' },
    { type: et.STAND, preview: 'preview/stand.png' }
  ]
}

WatchFace({
  onInit() {
    this.sensors = {}
    this.listeners = []
    this.editGroups = []
    this.slotWidgets = []
    this.phoenixAnim = null
    this.dateTextNormal = null
    this.dateTextAod = null
  },

  initSensors() {
    const createSafe = (id) => {
      try {
        return hmSensor.createSensor(id)
      } catch (e) {
        return null
      }
    }

    this.sensors.time = createSafe(hmSensor.id.TIME)
    this.sensors.battery = createSafe(hmSensor.id.BATTERY)
    this.sensors.step = createSafe(hmSensor.id.STEP)
    this.sensors.heart = createSafe(hmSensor.id.HEART)
    this.sensors.spo2 = createSafe(hmSensor.id.SPO2)
    this.sensors.calorie = createSafe(hmSensor.id.CALORIE)
    this.sensors.distance = createSafe(hmSensor.id.DISTANCE)
    this.sensors.stress = createSafe(hmSensor.id.STRESS)
    this.sensors.pai = createSafe(hmSensor.id.PAI)
    this.sensors.stand = createSafe(hmSensor.id.STAND)
  },

  readMetric(editType) {
    const et = hmUI.edit_type
    const s = this.sensors

    switch (editType) {
      case et.BATTERY: {
        const val = s.battery ? Number(s.battery.current || 0) : 0
        return {
          icon: 'icons/battery.png',
          shortText: `${val}%`,
          fullText: `電量 ${val}%`,
          ratio: Math.max(0, Math.min(1, val / 100)),
          arcColor: 0xff9628
        }
      }
      case et.STEP: {
        const cur = s.step ? Number(s.step.current || 0) : 0
        const target = s.step && s.step.target ? Number(s.step.target) : 10000
        return {
          icon: 'icons/step.png',
          shortText: formatNumberWithCommas(cur),
          fullText: `步數 ${formatNumberWithCommas(cur)}`,
          ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
          arcColor: 0xff7d1e
        }
      }
      case et.HEART: {
        const cur = s.heart ? Number(s.heart.last || s.heart.current || 0) : 0
        const txt = cur > 0 ? `${cur} BPM` : '-- BPM'
        return {
          icon: 'icons/heart.png',
          shortText: txt,
          fullText: `心率 ${txt}`,
          ratio: cur > 0 ? Math.max(0.08, Math.min(1, (cur - 40) / 140)) : 0,
          arcColor: 0xff5a23
        }
      }
      case et.SPO2: {
        const cur = s.spo2 ? Number(s.spo2.current || 0) : 0
        const txt = cur > 0 ? `${cur}%` : '--%'
        return {
          icon: 'icons/spo2.png',
          shortText: `SpO2 ${txt}`,
          fullText: `SpO2 ${txt}`,
          ratio: cur > 0 ? Math.max(0, Math.min(1, cur / 100)) : 0,
          arcColor: 0xff4d36
        }
      }
      case et.CAL: {
        const cur = s.calorie ? Number(s.calorie.current || 0) : 0
        const target = s.calorie && s.calorie.target ? Number(s.calorie.target) : 500
        return {
          icon: 'icons/cal.png',
          shortText: `${cur} kcal`,
          fullText: `消耗 ${cur} kcal`,
          ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
          arcColor: 0xff8418
        }
      }
      case et.DISTANCE: {
        const meters = s.distance ? Number(s.distance.current || 0) : 0
        const km = (meters / 1000).toFixed(2)
        return {
          icon: 'icons/dist.png',
          shortText: `${km} km`,
          fullText: `距離 ${km} km`,
          ratio: Math.max(0, Math.min(1, meters / 8000)),
          arcColor: 0xffaa33
        }
      }
      case et.STRESS: {
        const cur = s.stress ? Number(s.stress.current || 0) : 0
        const txt = cur > 0 ? `${cur}` : '--'
        return {
          icon: 'icons/stress.png',
          shortText: `壓力 ${txt}`,
          fullText: `壓力 ${txt}`,
          ratio: Math.max(0, Math.min(1, cur / 100)),
          arcColor: 0xffa030
        }
      }
      case et.PAI_DAILY:
      case et.PAI: {
        const cur = s.pai ? Number(s.pai.dailypai || s.pai.totalpai || 0) : 0
        return {
          icon: 'icons/pai.png',
          shortText: `PAI ${cur}`,
          fullText: `PAI ${cur}`,
          ratio: Math.max(0, Math.min(1, cur / 100)),
          arcColor: 0xffc040
        }
      }
      case et.STAND: {
        const cur = s.stand ? Number(s.stand.current || 0) : 0
        const target = s.stand && s.stand.target ? Number(s.stand.target) : 12
        return {
          icon: 'icons/stand.png',
          shortText: `${cur}/${target}h`,
          fullText: `站立 ${cur}/${target}h`,
          ratio: Math.max(0, Math.min(1, cur / Math.max(1, target))),
          arcColor: 0xff9a3c
        }
      }
      default: {
        const val = s.battery ? Number(s.battery.current || 0) : 0
        return {
          icon: 'icons/battery.png',
          shortText: `${val}%`,
          fullText: `電量 ${val}%`,
          ratio: Math.max(0, Math.min(1, val / 100)),
          arcColor: 0xff9628
        }
      }
    }
  },

  updateDate() {
    const t = this.sensors.time
    if (!t) return
    const month = t.month || 1
    const day = t.day || 1
    const weekIdx = Math.max(0, Math.min(6, (t.week || 1) - 1))
    const label = `${month}月${day}日 週${WEEK_TC[weekIdx]}`

    if (this.dateTextNormal) {
      this.dateTextNormal.setProperty(hmUI.prop.TEXT, label)
    }
    if (this.dateTextAod) {
      this.dateTextAod.setProperty(hmUI.prop.TEXT, label)
    }
  },

  updateAllSlots() {
    for (let i = 0; i < this.slotWidgets.length; i++) {
      const slot = this.slotWidgets[i]
      const currentType = slot.editGroup.getProperty(hmUI.prop.CURRENT_TYPE) || slot.defaultType
      const data = this.readMetric(currentType)

      slot.iconWidget.setProperty(hmUI.prop.MORE, {
        x: slot.iconX,
        y: slot.iconY,
        w: 26,
        h: 26,
        src: data.icon
      })

      slot.textWidget.setProperty(hmUI.prop.TEXT, slot.useFullText ? data.fullText : data.shortText)

      if (slot.arcWidget && slot.arcCfg) {
        const level = Math.max(0, Math.min(100, Math.round(data.ratio * 100)))
        slot.arcWidget.setProperty(hmUI.prop.MORE, {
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
    }
  },

  buildEditableSlots() {
    const optionalTypes = getOptionalTypes()
    const et = hmUI.edit_type

    const slotDefs = [
      // Slot 1: Top-Right (Default: Battery + top-right arc)
      {
        edit_id: 101,
        defaultType: et.BATTERY,
        box: { x: 294, y: 58, w: 124, h: 62 },
        selImg: 'editor/slot_top_sel.png',
        unselImg: 'editor/slot_top_unsel.png',
        tipsOffset: { x: -16, y: 66 },
        iconX: 314,
        iconY: 76,
        textCfg: { x: 342, y: 74, w: 72, h: 28, size: 17, align: hmUI.align.LEFT, color: 0xffdc9b },
        useFullText: false,
        arcCfg: { start: 14, end: 62 }
      },
      // Slot 2: Bottom-Left (Default: Steps + bottom-left arc)
      {
        edit_id: 102,
        defaultType: et.STEP,
        box: { x: 62, y: 278, w: 118, h: 76 },
        selImg: 'editor/slot_side_sel.png',
        unselImg: 'editor/slot_side_unsel.png',
        tipsOffset: { x: -10, y: -38 },
        iconX: 108,
        iconY: 284,
        textCfg: { x: 64, y: 314, w: 114, h: 30, size: 20, align: hmUI.align.CENTER_H, color: 0xffdca5 },
        useFullText: false,
        arcCfg: { start: 252, end: 208 }
      },
      // Slot 3: Bottom-Right (Default: Heart Rate + bottom-right arc)
      {
        edit_id: 103,
        defaultType: et.HEART,
        box: { x: 300, y: 278, w: 118, h: 76 },
        selImg: 'editor/slot_side_sel.png',
        unselImg: 'editor/slot_side_unsel.png',
        tipsOffset: { x: -28, y: -38 },
        iconX: 346,
        iconY: 284,
        textCfg: { x: 302, y: 314, w: 114, h: 30, size: 20, align: hmUI.align.CENTER_H, color: 0xffcd9b },
        useFullText: false,
        arcCfg: { start: 108, end: 152 }
      },
      // Slot 4: Bottom-Center (Default: SpO2)
      {
        edit_id: 104,
        defaultType: et.SPO2,
        box: { x: 157, y: 375, w: 166, h: 44 },
        selImg: 'editor/slot_bot_sel.png',
        unselImg: 'editor/slot_bot_unsel.png',
        tipsOffset: { x: 5, y: -38 },
        iconX: 162,
        iconY: 384,
        textCfg: { x: 190, y: 381, w: 132, h: 32, size: 20, align: hmUI.align.LEFT, color: 0xffc391 },
        useFullText: true,
        arcCfg: null
      }
    ]

    for (let i = 0; i < slotDefs.length; i++) {
      const def = slotDefs[i]

      // IMPORTANT: Never set show_level: ONLY_EDIT on WATCHFACE_EDIT_GROUP
      // so firmware preserves CURRENT_TYPE in normal mode.
      const editGroup = hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_GROUP, {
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
        arcWidget = hmUI.createWidget(hmUI.widget.ARC_PROGRESS, {
          center_x: 240,
          center_y: 240,
          radius: 204,
          start_angle: def.arcCfg.start,
          end_angle: def.arcCfg.end,
          line_width: 8,
          corner_flag: 0,
          color: 0xff9628,
          level: 0,
          show_level: hmUI.show_level.ONLY_NORMAL
        })
      }

      const iconWidget = hmUI.createWidget(hmUI.widget.IMG, {
        x: def.iconX,
        y: def.iconY,
        w: 26,
        h: 26,
        src: 'icons/battery.png',
        show_level: hmUI.show_level.ONLY_NORMAL
      })

      const textWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: def.textCfg.x,
        y: def.textCfg.y,
        w: def.textCfg.w,
        h: def.textCfg.h,
        color: def.textCfg.color,
        text_size: def.textCfg.size,
        align_h: def.textCfg.align,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.NONE,
        text: '--',
        show_level: hmUI.show_level.ONLY_NORMAL
      })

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
        useFullText: def.useFullText
      })
    }

    // Edit-mode overlay masks (ONLY_EDIT)
    hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_MASK, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'editor/mask100.png',
      show_level: hmUI.show_level.ONLY_EDIT
    })

    hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_FG_MASK, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'editor/mask70.png',
      show_level: hmUI.show_level.ONLY_EDIT
    })
  },

  registerListeners() {
    const bindChange = (sensorObj, eventName, handler) => {
      if (!sensorObj || typeof sensorObj.addEventListener !== 'function') return
      try {
        sensorObj.addEventListener(eventName, handler)
        this.listeners.push({ sensorObj, eventName, handler })
      } catch (e) {}
    }

    const refreshSlots = () => this.updateAllSlots()
    const refreshDate = () => this.updateDate()

    if (this.sensors.time) {
      bindChange(this.sensors.time, this.sensors.time.event.MINUTEEND, () => {
        refreshDate()
        refreshSlots()
      })
      bindChange(this.sensors.time, this.sensors.time.event.DAYCHANGE, refreshDate)
    }
    if (this.sensors.battery) {
      bindChange(this.sensors.battery, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.step) {
      bindChange(this.sensors.step, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.heart) {
      bindChange(this.sensors.heart, hmSensor.event.LAST, refreshSlots)
      bindChange(this.sensors.heart, hmSensor.event.CURRENT, refreshSlots)
    }
    if (this.sensors.spo2) {
      bindChange(this.sensors.spo2, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.calorie) {
      bindChange(this.sensors.calorie, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.distance) {
      bindChange(this.sensors.distance, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.stress) {
      bindChange(this.sensors.stress, hmSensor.event.CHANGE, refreshSlots)
    }
    if (this.sensors.stand) {
      bindChange(this.sensors.stand, hmSensor.event.CHANGE, refreshSlots)
    }
  },

  build() {
    this.initSensors()

    // 1. Pre-rendered Static Background (NORMAL only; AOD stays pure #000000)
    hmUI.createWidget(hmUI.widget.IMG, {
      x: 0,
      y: 0,
      w: 480,
      h: 480,
      src: 'bg.png',
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // 2. Dynamic Animated Fire Rescue Phoenix Centerpiece (12-frame seamless loop)
    this.phoenixAnim = hmUI.createWidget(hmUI.widget.IMG_ANIM, {
      x: 90,
      y: 178,
      anim_path: 'anim',
      anim_prefix: 'phoenix',
      anim_ext: 'png',
      anim_fps: 10,
      anim_size: 12,
      repeat_count: 0,
      anim_repeat: true,
      anim_status: hmUI.anim_status.START,
      display_on_restart: true,
      default_frame_index: 0,
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // Top-center subtle battery indicator badge (matching reference)
    hmUI.createWidget(hmUI.widget.IMG, {
      x: 226,
      y: 40,
      w: 28,
      h: 14,
      src: 'icons/bat_top.png',
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // 3. Traditional Chinese Date & Weekday (e.g. 12月27日 週日)
    this.dateTextNormal = hmUI.createWidget(hmUI.widget.TEXT, {
      x: 110,
      y: 66,
      w: 260,
      h: 32,
      color: 0xffd696,
      text_size: 22,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V,
      text_style: hmUI.text_style.NONE,
      text: '',
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // AOD Date & Weekday (low-OPR warm amber)
    this.dateTextAod = hmUI.createWidget(hmUI.widget.TEXT, {
      x: 110,
      y: 66,
      w: 260,
      h: 32,
      color: 0xc88038,
      text_size: 22,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V,
      text_style: hmUI.text_style.NONE,
      text: '',
      show_level: hmUI.show_level.ONLY_AOD
    })

    // 4. Large Bold Digital Time (HH:MM) — Normal Mode
    hmUI.createWidget(hmUI.widget.IMG_TIME, {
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
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // Digital Seconds Colon + :SS — Normal Mode
    hmUI.createWidget(hmUI.widget.IMG, {
      x: 308,
      y: 132,
      w: 12,
      h: 38,
      src: 'digits/sec_colon.png',
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    hmUI.createWidget(hmUI.widget.IMG_TIME, {
      second_zero: 1,
      second_startX: 320,
      second_startY: 132,
      second_array: SEC_DIGITS,
      second_space: 0,
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // AOD Digital Time (HH:MM only, no seconds, outlined amber <= 10% OPR)
    hmUI.createWidget(hmUI.widget.IMG_TIME, {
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
      show_level: hmUI.show_level.ONLY_AOD
    })

    // 5. Outer-Ring Sweep Seconds Comet (15 Hz smooth sweep, NORMAL only)
    hmUI.createWidget(hmUI.widget.TIME_POINTER, {
      second_path: 'hands/sweep_sec.png',
      second_centerX: 240,
      second_centerY: 240,
      second_posX: 110,
      second_posY: 240,
      fresh_frequency: 15,
      show_level: hmUI.show_level.ONLY_NORMAL
    })

    // 6. Four Editable Data Zones (Battery, Steps, Heart Rate, SpO2 + 5 more metrics)
    this.buildEditableSlots()

    // Initial render
    this.updateDate()
    this.updateAllSlots()
    this.registerListeners()

    // 7. Lifecycle Delegate — refresh edits & manage animation power state
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, {
      resume_call: () => {
        this.updateDate()
        this.updateAllSlots()
        if (this.phoenixAnim) {
          try {
            this.phoenixAnim.setProperty(hmUI.prop.ANIM_STATUS, hmUI.anim_status.START)
          } catch (e) {}
        }
      },
      pause_call: () => {
        if (this.phoenixAnim) {
          try {
            this.phoenixAnim.setProperty(hmUI.prop.ANIM_STATUS, hmUI.anim_status.PAUSE)
          } catch (e) {}
        }
      }
    })
  },

  onDestroy() {
    for (let i = 0; i < this.listeners.length; i++) {
      const item = this.listeners[i]
      try {
        if (item.sensorObj && typeof item.sensorObj.removeEventListener === 'function') {
          item.sensorObj.removeEventListener(item.eventName, item.handler)
        }
      } catch (e) {}
    }
    this.listeners = []
  }
})
