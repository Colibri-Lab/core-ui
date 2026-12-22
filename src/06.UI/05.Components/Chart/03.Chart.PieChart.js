/**
 * Pie (donut) chart component rendered with SVG.
 * Segment colors come from the theme variables --chart-color-1 ... --chart-color-8,
 * so they can be redefined in a theme or in the container where the chart is used.
 * @class
 * @extends Colibri.UI.Component
 * @memberof Colibri.UI.Chart
 * @example
 * ```
 * const pie = new Colibri.UI.Chart.PieChart('pie', this);
 * pie.title = 'Connections';
 * pie.value = [
 *     {title: 'Active', value: 10},
 *     {title: 'Waiting', value: 5, color: 'var(--color-warning)'}
 * ];
 * ```
 */
Colibri.UI.Chart.PieChart = class extends Colibri.UI.Component {

    /**
     * Number of palette colors defined in the theme
     * @const {number}
     */
    static PaletteSize = 8;

    /**
     * SVG view box size
     * @const {number}
     */
    static ViewBoxSize = 42;

    /**
     * @constructor
     * @param {string} name name of component
     * @param {Element|Colibri.UI.Component} container container of component
     */
    constructor(name, container) {
        super(name, container, Element.create('div'));
        this.AddClass('app-component-piechart');

        this._value = [];
        this._donut = true;
        this._showLegend = true;

        this._titleElement = new Colibri.UI.Component('piechart-title', this);
        this._titleElement.AddClass('piechart-title');

        this._body = new Colibri.UI.Component('piechart-body', this);
        this._body.AddClass('piechart-body');
        this._body.shown = true;

        this._diagram = new Colibri.UI.Component('piechart-diagram', this._body);
        this._diagram.AddClass('piechart-diagram');
        this._diagram.shown = true;

        this._legend = new Colibri.UI.Component('piechart-legend', this._body);
        this._legend.AddClass('piechart-legend');
        this._legend.shown = true;

        this._showValue();
    }

    /**
     * Chart title
     * @type {String}
     */
    get title() {
        return this._title;
    }
    /**
     * Chart title
     * @type {String}
     */
    set title(value) {
        this._title = this._convertProperty('String', value);
        this._showTitle();
    }
    /**
     * @ignore
     * @private
     */
    _showTitle() {
        this._titleElement.value = String(this._title ?? '').encodeHTML();
        this._titleElement.shown = !!this._title;
    }

    /**
     * Render the chart as a donut (true) or as a filled pie (false)
     * @type {Boolean}
     */
    get donut() {
        return this._donut;
    }
    /**
     * Render the chart as a donut (true) or as a filled pie (false)
     * @type {Boolean}
     */
    set donut(value) {
        this._donut = this._convertProperty('Boolean', value);
        this._showValue();
    }

    /**
     * Show the legend
     * @type {Boolean}
     */
    get showLegend() {
        return this._showLegend;
    }
    /**
     * Show the legend
     * @type {Boolean}
     */
    set showLegend(value) {
        this._showLegend = this._convertProperty('Boolean', value);
        this._legend.shown = this._showLegend;
    }

    /**
     * Chart data: array of objects {title, value, color?}
     * @type {Array}
     */
    get value() {
        return this._value;
    }
    /**
     * Chart data: array of objects {title, value, color?}
     * @type {Array}
     */
    set value(value) {
        this._value = this._convertProperty('Array', value) ?? [];
        this._showValue();
    }

    /**
     * @ignore
     * @private
     */
    _showValue() {
        const items = (Array.isArray(this._value) ? this._value : []).map((item, index) => {
            const value = parseFloat(item?.value);
            return {
                title: String(item?.title ?? ''),
                value: isNaN(value) || value < 0 ? 0 : value,
                color: item?.color ?? null,
                index: index
            };
        });
        const total = items.reduce((sum, item) => sum + item.value, 0);

        this._diagram.value = this._createSvg(items, total);
        this._legend.value = items.map(item => this._createLegendItem(item, total)).join('');
    }

    /**
     * Creates the SVG markup of the diagram
     * @ignore
     * @private
     * @param {Array} items normalized items
     * @param {number} total sum of values
     * @returns {string}
     */
    _createSvg(items, total) {
        const size = Colibri.UI.Chart.PieChart.ViewBoxSize;
        const center = size / 2;
        const radius = this._donut ? 15.9155 : 7.9577;
        const strokeWidth = this._donut ? 5 : radius * 2;
        const circumference = 2 * Math.PI * radius;
        const circle = (className, style, dash, offset, tooltip) => '<circle class="' + className + '" cx="' + center + '" cy="' + center + '" r="' + radius + '" fill="none" stroke-width="' + strokeWidth + '"' +
            (style ? ' style="' + style + '"' : '') +
            (dash ? ' stroke-dasharray="' + dash + '" stroke-dashoffset="' + offset + '"' : '') +
            '>' + (tooltip ? '<title>' + tooltip + '</title>' : '') + '</circle>';

        let svg = '<svg viewBox="0 0 ' + size + ' ' + size + '" xmlns="http://www.w3.org/2000/svg">';
        svg += circle('piechart-track', null, null, null, null);

        let start = 0;
        for (const item of items) {
            if (total <= 0 || item.value <= 0) {
                continue;
            }
            const length = item.value / total * circumference;
            const style = item.color ? 'stroke: ' + String(item.color).encodeHTML() : '';
            const tooltip = item.title.encodeHTML() + ': ' + item.value + ' (' + this._percent(item.value, total) + ')';
            svg += circle('piechart-segment ' + this._colorClass(item.index), style, length + ' ' + (circumference - length), circumference / 4 - start, tooltip);
            start += length;
        }

        svg += '</svg>';
        return svg;
    }

    /**
     * Creates the legend item markup
     * @ignore
     * @private
     * @param {Object} item normalized item
     * @param {number} total sum of values
     * @returns {string}
     */
    _createLegendItem(item, total) {
        const style = item.color ? ' style="background: ' + String(item.color).encodeHTML() + '"' : '';
        return '<div class="piechart-legend-item">' +
            '<span class="piechart-legend-marker ' + this._colorClass(item.index) + '"' + style + '></span>' +
            '<span class="piechart-legend-title">' + item.title.encodeHTML() + '</span>' +
            '<span class="piechart-legend-value">' + item.value + ' · ' + this._percent(item.value, total) + '</span>' +
            '</div>';
    }

    /**
     * Returns the palette class for the item index
     * @ignore
     * @private
     * @param {number} index item index
     * @returns {string}
     */
    _colorClass(index) {
        return '-color-' + (index % Colibri.UI.Chart.PieChart.PaletteSize + 1);
    }

    /**
     * Formats the item percentage
     * @ignore
     * @private
     * @param {number} value item value
     * @param {number} total sum of values
     * @returns {string}
     */
    _percent(value, total) {
        return (total > 0 ? Math.round(value / total * 100) : 0) + '%';
    }

}
