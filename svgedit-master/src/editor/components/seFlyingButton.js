/* globals svgEditor */
import { t } from '../locale.js'

/**
 * @class FlyingButton
 */
export class FlyingButton extends HTMLElement {
  /**
    * @function constructor
    */
  constructor () {
    super()
    // create the shadowDom and insert the template
    this.imgPath = svgEditor.configObj.curConfig.imgPath
    this.template = this.createTemplate(this.imgPath)
    this._shadowRoot = this.attachShadow({ mode: 'open' })
    this._shadowRoot.append(this.template.content.cloneNode(true))
    // locate the component
    this.$button = this._shadowRoot.querySelector('.menu-button')
    this.$handle = this._shadowRoot.querySelector('.handle')
    this.$overall = this._shadowRoot.querySelector('.overall')
    this.$img = this._shadowRoot.querySelector('img')
    this.$menu = this._shadowRoot.querySelector('.menu')
    // the last element of the div is the slot
    // we retrieve all elements added in the slot (i.e. se-buttons)
    this.$elements = this.$menu.lastElementChild.assignedElements()

    // Closes opened menu on click
    document.addEventListener('click', e => {
      if (this.opened) {
        this.opened = false
      }
    })
  }

  /**
   * @function createTemplate
   * @param {string} imgPath
   * @returns {any} template
   */

  createTemplate (imgPath) {
    const template = document.createElement('template')
    template.innerHTML = `
      <style>
        :host {
          position:relative;
        }
        @keyframes btnHover {
          from {
            background-color: transparent;
          }

          to {
            background-color: var(--icon-bg-color-hover);
          }
        }
        .overall .menu-button:hover {
          animation: btnHover 0.2s forwards;
        }
        img {
          border: none;
          width: 24px;
          height: 24px;
          filter: var(--se-icon-filter, brightness(0) invert(0.92));
        }
        .overall.pressed .menu-button {
          background-color: rgba(0, 240, 255, 0.28) !important;
          box-shadow: 0 0 10px rgba(0, 240, 255, 0.35), inset 0 0 0 1.5px rgba(0, 240, 255, 0.75) !important;
          border-radius: 4px !important;
        }
        .disabled {
          opacity: 0.3;
          cursor: default;
        }
        .menu-button {
          height: 24px;
          width: 24px;
          margin: 2px 1px 4px;
          padding: 3px;
          background-color: var(--icon-bg-color);
          cursor: pointer;
          position: relative;
          border-radius: 3px;
          overflow: hidden;
        }
        .handle {
          height: 8px;
          width: 8px;
          background-image: url(${imgPath}/handle.svg);
          position:absolute;
          bottom: 0px;
          right: 0px;
        }
        .button-icon {
        }
        .menu {
          position: fixed;
          background: none !important;
          display:none;
          margin-left: 34px;
          z-index: 80;
        }
        .open {
          display: flex;
        }
        .menu.list {
          flex-direction: column;
          gap: 2px;
          margin-left: 46px;
          padding: 6px;
          background: var(--se-menu-bg, #1b2130) !important;
          border: 1px solid var(--se-menu-border, rgba(255, 255, 255, 0.08));
          border-radius: 8px;
          box-shadow: var(--se-menu-shadow, 0 16px 40px rgba(0, 0, 0, 0.45));
        }
        .menu.list ::slotted(se-button) {
          display: flex;
          width: 220px;
        }
        .menu-item {
          align-content: flex-start;
          height: 24px;
          width: 24px;
          top:0px;
          left:0px;
        }
        .overall {
          background: none !important;
        }
        @media (any-pointer: coarse), (max-width: 1023px) {
          .menu-button {
            height: 36px;
            width: 36px;
            margin: 0;
            padding: 6px;
          }
          .menu {
            margin-left: 52px;
          }
          .menu-item {
            height: 44px;
            width: 44px;
          }
          .handle {
            height: 12px;
            width: 12px;
          }
        }
      </style>

      <div class="overall">
        <div class="menu">
          <slot></slot>
        </div>
        <div class="menu-button">
          <img class="button-icon" src="logo.svg" alt="icon">
          <div class="handle"></div>
        </div>
      </div>`
    return template
  }

  /**
   * @function observedAttributes
   * @returns {any} observed
   */
  static get observedAttributes () {
    return ['title', 'pressed', 'disabled', 'opened']
  }

  /**
   * @function attributeChangedCallback
   * @param {string} name
   * @param {string} oldValue
   * @param {string} newValue
   * @returns {void}
   */
  attributeChangedCallback (name, oldValue, newValue) {
    if (oldValue === newValue) return
    switch (name) {
      case 'title':
        {
          const shortcut = this.getAttribute('shortcut')
          this.$button.setAttribute('title', `${t(newValue)} ${shortcut ? `[${t(shortcut)}]` : ''}`)
        }
        break
      case 'pressed':
        if (newValue) {
          this.$overall.classList.add('pressed')
        } else {
          this.$overall.classList.remove('pressed')
        }
        break
      case 'opened':
        if (newValue) {
          this.$menu.classList.add('open')
        } else {
          this.$menu.classList.remove('open')
        }
        break
      case 'disabled':
        if (newValue) {
          this.$overall.classList.add('disabled')
        } else {
          this.$overall.classList.remove('disabled')
        }
        break
      default:
        console.error(`unknown attribute: ${name}`)
        break
    }
  }

  /**
   * @function get
   * @returns {any}
   */
  get title () {
    return this.getAttribute('title')
  }

  /**
   * @function set
   * @returns {void}
   */
  set title (value) {
    this.setAttribute('title', value)
  }

  /**
   * @function get
   * @returns {any}
   */
  get pressed () {
    return this.hasAttribute('pressed')
  }

  /**
   * @function set
   * @returns {void}
   */
  set pressed (value) {
    // boolean value => existence = true
    if (value) {
      this.setAttribute('pressed', 'true')
    } else {
      this.removeAttribute('pressed', '')
      // close also the menu if open
      this.removeAttribute('opened')
    }
  }

  /**
   * @function get
   * @returns {any}
   */
  get opened () {
    return this.hasAttribute('opened')
  }

  /**
   * @function set
   * @returns {void}
   */
  set opened (value) {
    // boolean value => existence = true
    if (value) {
      this.setAttribute('opened', 'opened')
    } else {
      this.removeAttribute('opened')
    }
  }

  /**
   * @function get
   * @returns {any}
   */
  get disabled () {
    return this.hasAttribute('disabled')
  }

  /**
   * @function set
   * @returns {void}
   */
  set disabled (value) {
    // boolean value => existence = true
    if (value) {
      this.setAttribute('disabled', 'true')
    } else {
      this.removeAttribute('disabled', '')
    }
  }

  /**
   * @function connectedCallback
   * @returns {void}
   */
  connectedCallback () {
    const slot = this.shadowRoot.querySelector('slot')
    const assigned = slot.assignedElements()
    this.activeSlot = this.querySelector('#tool_path') || assigned[0]
    if (!this.activeSlot) return
    const ownIcon = this.getAttribute('src')
    this.$img.setAttribute('src', this.imgPath + '/' + (ownIcon || this.activeSlot.getAttribute('src')))
    if (this.getAttribute('variant') === 'list') this.$menu.classList.add('list')
    // capture click event on the button to manage the logic
    const onClickHandler = (ev) => {
      ev.stopPropagation()
      const isHandle = ev.target === this.$handle || (ev.target && ev.target.classList && ev.target.classList.contains('handle'))
      if (isHandle) {
        if (this.opened) {
          this.removeAttribute('opened')
        } else {
          this.openMenu()
        }
        return
      }

      if (ev.target.nodeName === 'SE-BUTTON') {
        this.$img.setAttribute('src', this.imgPath + '/' + ev.target.getAttribute('src'))
        this.activeSlot = ev.target
        this.setAttribute('pressed', 'pressed')
        this.removeAttribute('opened')
        return
      }

      // Click on flying button body (icon img, button div, or host element)
      if (this.pressed) {
        this.openMenu()
      } else {
        this.activeSlot.click()
        this.setAttribute('pressed', 'pressed')
      }
    }
    // capture event from button, handle, and slots
    svgEditor.$click(this.$button, onClickHandler)
    svgEditor.$click(this, onClickHandler)
    svgEditor.$click(this.$handle, onClickHandler)
  }

  openMenu () {
    const rect = this.getBoundingClientRect()
    this.$menu.style.top = rect.top + 'px'
    this.$menu.style.left = (rect.right + 8) + 'px'
    this.$menu.style.marginLeft = '0'
    this.setAttribute('opened', 'opened')
  }

  click () {
    if (this.activeSlot) {
      this.activeSlot.click()
      this.setAttribute('pressed', 'pressed')
    }
  }
}

// Register
customElements.define('se-flyingbutton', FlyingButton)
