/**
 * Download generating informer
 * Shows the progress of file generation and allows to close the informer
 * If generation completed shows a link or button to download the file
 * @example
 * ```
 * const informer = new Colibri.UI.Informers.Download('downloadInformer', parent);
 * informer.Add({
 *     title: 'Generating file',
 *     icon: 'Colibri.UI.SomeIcon',
 *     percent: 0,
 *     link: null
 * });
 * ```
 * @class
 * @extends Colibri.UI.FlexBox
 * @memberof Colibri.UI.Informers
 */
Colibri.UI.Informers.Download = class extends Colibri.UI.FlexBox {
    
    /**
     * @constructor
     * @param {string} name name of component
     * @param {Element|Colibri.UI.component} container container of component
     */
    constructor(name, container) {
        /* создаем компонент и передаем шаблон */
        super(name, container, Colibri.UI.Templates['Colibri.UI.Informers.Download']);
        this.AddClass('colibri-ui-informers-download');

        this._list = this.Children('list');
        this._listGroup = this.Children('list/group');

        this._list.AddHandler('ItemClicked', this.__listItemClicked, false, this);

        this._handle = this.Children('handle');
        this._dragStartHandler = (e) => this.__handlePointerDown(e);
        this._dragMoveHandler = (e) => this.__handlePointerMove(e);
        this._dragEndHandler = (e) => this.__handlePointerUp(e);
        this._resizeHandler = () => this._applyTop(this._top);
        window.addEventListener('resize', this._resizeHandler);

        this._top = null;
        const savedTop = parseFloat(App.Browser.Get('colibri-informers-download-top'));
        if(!isNaN(savedTop)) {
            this._top = savedTop;
        }

        this.movable = true;

    }

    /**
     * Allows the user to move the informer up and down with the handle
     * @type {Boolean}
     */
    get movable() {
        return this._movable;
    }
    /**
     * Allows the user to move the informer up and down with the handle
     * @type {Boolean}
     */
    set movable(value) {
        this._movable = this._convertProperty('Boolean', value);
        this._showMovable();
    }
    /**
     * Shows or hides the handle and binds its events
     * @private
     * @ignore
     */
    _showMovable() {
        this._handle.shown = this._movable;
        this._handle.container.removeEventListener('pointerdown', this._dragStartHandler);
        if(this._movable) {
            this._handle.container.addEventListener('pointerdown', this._dragStartHandler);
        }
    }

    /**
     * Sets the vertical position keeping the informer inside the viewport
     * @private
     * @ignore
     * @param {number|null} top top offset in pixels, null for the default position
     */
    _applyTop(top) {
        if(top === null || top === undefined) {
            this._element.style.top = '';
            return;
        }
        const max = Math.max(0, window.innerHeight - this._element.offsetHeight);
        this._top = Math.min(Math.max(0, top), max);
        this._element.style.top = this._top + 'px';
    }

    /**
     * Starts moving the informer
     * @private
     * @param {PointerEvent} e pointer event
     */
    __handlePointerDown(e) {
        if(e.button !== undefined && e.button !== 0) {
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        this._dragStartY = e.clientY;
        this._dragStartTop = this._element.getBoundingClientRect().top;
        this._handle.container.setPointerCapture(e.pointerId);
        this._handle.container.addEventListener('pointermove', this._dragMoveHandler);
        this._handle.container.addEventListener('pointerup', this._dragEndHandler);
        this._handle.container.addEventListener('pointercancel', this._dragEndHandler);
        this.AddClass('-moving');
    }

    /**
     * Moves the informer
     * @private
     * @param {PointerEvent} e pointer event
     */
    __handlePointerMove(e) {
        this._applyTop(this._dragStartTop + e.clientY - this._dragStartY);
    }

    /**
     * Finishes moving the informer and remembers its position
     * @private
     * @param {PointerEvent} e pointer event
     */
    __handlePointerUp(e) {
        this._handle.container.releasePointerCapture(e.pointerId);
        this._handle.container.removeEventListener('pointermove', this._dragMoveHandler);
        this._handle.container.removeEventListener('pointerup', this._dragEndHandler);
        this._handle.container.removeEventListener('pointercancel', this._dragEndHandler);
        this.RemoveClass('-moving');
        if(this._top !== null) {
            App.Browser.Set('colibri-informers-download-top', this._top);
        }
    }

    /**
     * Disposes the component
     * @public
     */
    Dispose() {
        window.removeEventListener('resize', this._resizeHandler);
        super.Dispose();
    }

    /**
     * Register events
     * @protected
     */
    _registerEvents() {
        super._registerEvents();
        this.RegisterEvent('CloseClicked', false, 'When close button is clicked');
    }

    /**
     * Dispose item
     * @param {object} args log message arguments
     * @public
     */
    DisposeItem(args) {
        this.Dispatch('Clicked', args);
        args.item.Dispose();
        if(this._listGroup.children === 0) {
            this.Hide();
        }
    }

    /**
     * List item clicked
     * @param {object} event event object
     * @param {object} args log message arguments
     * @private
     */
    __listItemClicked(event, args) {
        if(args.item.value.percent === 100) {
            this.DisposeItem(args);
        } else {
            App.Confirm.Show(
                'Закрыть информационный блок', 
                'Вы уверены, что хотите закрыть информационный блок? Генерация файла будет продолжена, и он появится вновь.', 
                'Закрыть', 
                'Отменить'
            ).then(() => {
                this.Dispatch('CloseClicked', args).then(() => {
                    this.DisposeItem(args);
                });
            }).catch(() => {});
        }
    }

    /**
     * Add informer
     * @param {object} informer informer object
     * @public
     */
    Add(informer) {
        this._listGroup.AddItem(informer);
        this.Show();
        this.BringToFront();
        this._applyTop(this._top);
    }


}