/**
 * The main application class.
 * @class
 * @extends Colibri.Events.Dispatcher
 * @memberof Colibri
 */
Colibri.App = class extends Colibri.Events.Dispatcher { 

    /**
     * Native host facade when running inside a Colibri.Native host.
     * @var {Colibri.Native.Device|null}
     * @private
     * @ignore
     */
    _nativeDevice = null;
    

    /**
     * Indicates wheter the App is initialized
     * @type {boolean}
     * @private
     */
    _initialized = false;

    /**
     * Indicates last change time
     * @type {string}
     * @private
     */
    _changeLastTime = null;

    /** 
     * Constructs a new instance of the Colibri.App class.
     * @constructor
     */
    constructor() {
        super('App'); 

        this._initialized = false;
 
        this._changeLastTime = Date.Now().getTime(); 
   
        this.RegisterEvents();  
        this.RegisterEventHandlers();
  
    } 

    /**
     * Cleans up resources used by the Colibri.App instance.
     * @public
     * @method
     */
    destructor() {
        this._actions = null;
        this._alertDialog = null;
        this._browser = null;
        this._comet = null;
        this._confirmDialog = null;
        this._db = null;
        this._device = null;
        this._nativeDevice?.Close();
        this._nativeDevice = null;
        this._loader = null;
        this._loadingBallun = null;
        this._loadingBox = null;
        this._notices = null;
        this._promptDialog = null;
        this._request = null;
        this._router = null;
    }

    /**
     * Registers application events.
     * @public
     * @method
     */
    RegisterEvents() { 
        this.RegisterEvent('Event', false, 'When any event dispatched');
        this.RegisterEvent('DocumentReady', false, 'When document is ready');
        this.RegisterEvent('DocumentChanged', false, 'When document changed'); 
        this.RegisterEvent('ApplicationReady', false, 'Application is ready for use');
        this.RegisterEvent('ApplicationInitialized', false, 'When application is initialized completetly with modules');
        this.RegisterEvent('ThemeChanged', false, 'When the interface theme (light/dark) is changed');
        this.RegisterEvent('UserAuthorized', false, 'User is logged'); 
        this.RegisterEvent('UserUnauthorized', false, 'User is unlogged');
        this.RegisterEvent('DocumentShown', false, 'Document shown');
        this.RegisterEvent('DocumentHidden', false, 'Document hidden');
        this.RegisterEvent('DocumentUnloaded', false, 'Document well be unloaded');
        this.RegisterEvent('KeyDown', false, 'When key is down on document');
        this.RegisterEvent('KeyUp', false, 'When key is up on document');
        this.RegisterEvent('MouseDown', false, 'When mouse button is pressed on document');
        this.RegisterEvent('MouseUp', false, 'When mouse button is released on document');
        this.RegisterEvent('MouseMove', false, 'When mouse is moved on document');
    }

    /**
     * Registers event handlers.
     * @method
     */
    RegisterEventHandlers() {
        this.AddHandler('DocumentShown', Colibri.UI.UpdateMaxZIndex);
    }

    /**
     * Initializes the application with the specified configuration.
     * @method
     * @param {string} [name='app'] - The name of the application.
     * @param {number} [version=1] - The version of the application.
     * @param {string} [routerType=Colibri.Web.Router.RouteOnHash] - The type of router to use.
     * @param {string} [requestType=Colibri.IO.Request.RequestEncodeTypeEncrypted] - The type of request encoding to use.
     * @param {boolean} [initComet=false] - Whether to initialize Comet.
     * @param {boolean} [showLoader=true] - Whether to show the loader.
     * @param {string} [remoteDomain=null] - The remote domain for requests.
     * @param {string} [dateformat=null] - The date format.
     * @param {string} [numberformat=null] - The number format.
     * @param {string} [currency=null] - The currency format.
     * @param {string} [loadingIcon=null] - The loading icon.
     * @param {string} [csrfToken=null] - The CSRF token.
     * @returns {Promise} A promise that resolves when the application is initialized.
     */
    InitializeApplication(
        name = 'app',
        version = 1,
        routerType = Colibri.Web.Router.RouteOnHash, 
        requestType = Colibri.IO.Request.RequestEncodeTypeEncrypted,
        initComet = false,
        showLoader = true,
        remoteDomain = null,
        dateformat = null,
        numberformat = null,
        currency = null,
        loadingIcon = null,
        csrfToken = null
    ) {

        return new Promise((resolve, reject) => {

            if(this._initialized) {
                resolve();
                return;
            }
    
            this._name = name;
            this._version = version;
            this._isActive = true;
    
            Colibri.IO.Request.type = requestType;
            if(remoteDomain) {
                if(Array.isArray(remoteDomain)) {
                    this._remoteDomain = remoteDomain[0];
                    this._authDomain = remoteDomain[1] || remoteDomain[0];
                } else {
                    this._remoteDomain = remoteDomain;
                    this._authDomain = remoteDomain;
                }
            }
            else {
                this._remoteDomain = '';
                this._authDomain = '';
            }
    
            this._actions = new Colibri.Common.HashActions();  
            this._store = new Colibri.Storages.Store('app', {});
            this._request = new Colibri.Web.Request();
            this._router = new Colibri.Web.Router(routerType);
            this._device = new Colibri.Devices.Device();
            this._browser = new Colibri.Common.BrowserStorage();
            if (globalThis.ColibriNativeTransport && Colibri.Native?.Bridge && Colibri.Native?.Device) {
                this.InitializeNative(globalThis.ColibriNativeTransport);
            }
            this._session = new Colibri.Common.SessionStorage();
            this._db = new Colibri.Web.IndexDB(this._name, this._version);
            this._dateformat = dateformat;
            this._numberformat = numberformat;
            this._currency = currency;
            this._csrfToken = csrfToken;

            // reload mimetypes database
            Colibri.Common.MimeType.Reload();
    
            Colibri.Common.WaitForBody().then(() => {
                this.InitializeModules();
                if(showLoader) {
                    if(loadingIcon) {
                        this.Loader.icon = loadingIcon
                        this.Loader.showIcon = true;
                    }
                    this.Loader.Show();
                    this.Loader.StartProgress(200, 1.5);
                }
                this._loadingBox = new Colibri.UI.Loading('app-loading-box', document.body, Element.create('div'), true);
                this._confirmDialog = new Colibri.UI.ConfirmDialog('confirm', document.body, 600);
                this._promptDialog = new Colibri.UI.PromptDialog('prompt', document.body, 600);
                this._alertDialog = new Colibri.UI.AlertDialog('alert', document.body, 600);
                this._customToolTip = new Colibri.UI.ToolTip('tooltip', document.body);
                this._loadingBallun = new Colibri.UI.LoadingBallun('ballun', document.body);
                this.Dispatch('ApplicationInitialized', {});
            });
                
            
            // Делаем всякое после того, как DOM загрузился окончательно
            Colibri.Common.WaitForDocumentReady().then(() => { 
                this.Dispatch('DocumentReady');
    
                const headers = {};
                if (this._nativeDevice && globalThis.ColibriNativeConfig?.locale) {
                    headers['Colibri-Language'] = globalThis.ColibriNativeConfig.locale;
                }
                if(this._csrfToken) {
                    headers['X-CSRF-TOKEN'] = this._csrfToken;
                }
                let settingsPromise = Promise.resolve({status: 200, result: this._applicationSettings});
                if(!this._applicationSettings) {
                    settingsPromise = Colibri.IO.Request.Post(this._remoteDomain + '/settings', {}, headers);
                }
                settingsPromise.then((response) => {
                    if(response.status != 200) {                        
                        reject();
                    }
                    else {
                        Colibri.Common.StopTimer('app-settings-error');
                        const settings = (typeof response.result === 'string' ? JSON.parse(response.result) : response.result);
                        this._appSettings = settings;
                        this._store.Set('app.settings', settings);
    
                        if(initComet && settings.comet && settings.comet.host) {
                            this._comet = new Colibri.Web.Comet(settings.comet);
                            this._comet.AddHandler(['MessageReceived', 'MessagesMarkedAsRead', 'MessageRemoved'], (event, args) => {
                                if(!document.hasFocus()) {
                                    App.StartFlashTitle();
                                }
                                else {
                                    App.StopFlashTitle();
                                }
                            });
                        } 
                        document.addEventListener('visibilitychange', (e) => {
                            
                            if(initComet && settings.comet && settings.comet.host) {
                                App.StopFlashTitle();
                            }
    
                            if(document.hidden) {
                                App.Dispatch('DocumentHidden', {});
                            }
                            else {
                                App.Dispatch('DocumentShown', {});
                            }
                        });

                        window.addEventListener('beforeunload', (e) => {
                            App.Initialized = false;
                            App.Dispatch('DocumentUnloaded', {domEvent: e});  
                        });
    
                        if(settings?.screen?.theme === 'follow-device') {
                            if (this._nativeDevice) {
                                const applyNativeTheme = () => {
                                    this.SetTheme(this._nativeDevice.isDarkMode ? 'dark' : 'light');
                                };
                                this._nativeDevice.AddHandler('Ready', applyNativeTheme);
                                this._nativeDevice.AddHandler('ThemeChanged', (event, args) => {
                                    this.SetTheme(args.theme);
                                });
                                if (this._nativeDevice.platform !== Colibri.Native.Device.Platform.Unknown) {
                                    applyNativeTheme();
                                }
                            } else {
                                this._device.AddHandler('ThemeChanged', (event, args) => {
                                    App.SetTheme(args.current);
                                });
                                this.SetTheme(this._device.Theme);
                            }
                        }    
                        else {
                            this.SetTheme(settings?.screen?.theme ?? 'light');
                        }
    
                    }
    
                    // запускаем обработку экшенов в документе
                    this._router.HandleDomReady();
                    this._actions.HandleDomReady();
    
                    if(showLoader) {
                        Colibri.Common.Delay(1500).then(() => {
                            this.Loader.StopProgress();  
                            this.Loader.Hide();
                        });   
                    }
                     
                    Colibri.UI.UpdateMaxZIndex();
                    this.Dispatch('ApplicationReady');
                    resolve();
     
                }).catch(response => {
                    reject();
                });
    
                this._notices = new Colibri.UI.Notices('notices', document.body);
    
            });

            document.addEventListener("visibilitychange", () => {
                this._isActive = !document.hidden;
            });

            
    
            this._initialized = true;
            
        });


    }

    /**
     * Sets the theme for the application.
     * @param {string} theme - The theme to set.
     */
    SetTheme(theme) {
        const old = this.theme;
        document.body.classList.remove('prefer-dark');
        document.body.classList.remove('prefer-light');
        document.body.classList.add('prefer-' + theme);
        if (old !== theme) {
            this.Dispatch('ThemeChanged', {theme: theme, old: old});
        }
    }

    /**
     * Current interface theme: 'dark', 'light' or null when it is not set yet.
     * @type {string|null}
     */
    get theme() {
        if (document.body.classList.contains('prefer-dark')) {
            return 'dark';
        }
        if (document.body.classList.contains('prefer-light')) {
            return 'light';
        }
        return null;
    }

    /**
     * Initializes the modules.
     */
    InitializeModules() {
        Object.keys(App.Modules).forEach((module) => {
            try {
                eval(module + '.InitializeModule();');
            }
            catch(e) { }
        })
    }

    /**
     * Starts flashing the title of the document by appending "(*)" every second.
     */
    StartFlashTitle() {
        this.StopFlashTitle();

        this._title = document.title;
        this._flashInterval = setInterval(() => {
            document.title = document.title.indexOf('(*)') > -1 ? this._title : '(*) ' + this._title;
        }, 1000);
    }

    /**
     * Stops flashing the title of the document and restores the original title.
     */
    StopFlashTitle() {
        if(this._flashInterval) {
            if(this._title) {
                document.title = this._title;
            }
            clearInterval(this._flashInterval);
            this._flashInterval = -1;
        }
    }

    /**
     * Sends an event to CRM.
     * @param {string} module - The module name.
     * @param {string} form - The form name.
     * @param {string} cat1 - The category 1.
     * @param {string} cat2 - The category 2.
     * @param {number} duration - The duration.
     * @param {string} iddoc - The document ID.
     * @param {number} amountdoc - The document amount.
     */
    SendEventToCRM(module, form, cat1, cat2, duration, iddoc, amountdoc) {
        try {
            console.log(module, form, cat1, cat2, duration, iddoc, amountdoc);
            crmEvent(module, form, cat1, cat2, duration, iddoc, amountdoc);
        }
        catch(e) {
            // do nothing
        }
    }

    /**
     * Gets the version of the application.
     * @type {number} The version of the application.
     */
    get appVersion() {
        return this._appVersion;
    }

    /**
     * Gets the settings of the application.
     * @type {object} The settings of the application.
     */
    get appSettings() {
        return this._appSettings;
    }

    /**
     * Sets the version of the application.
     * @type {number} value - The version of the application.
     */
    set appVersion(value) {
        this._appVersion = value;
    }

    /**
     * Gets the name of the application.
     * @type {string} The name of the application.
     */
    get name() {
        return this._name;
    }

    /**
     * Gets the actions associated with the application.
     * @type {Colibri.Common.HashActions} The actions associated with the application.
     */
    get Actions() {
        return this._actions;
    } 
    
    /**
     * Gets the store associated with the application.
     * @type {Colibri.Storages.Store} The store associated with the application.
     */
    get Store() {
        return this._store;
    }

    /**
     * Gets the request associated with the application.
     * @type {Colibri.Web.Request} The request associated with the application.
     */
    get Request() {
        return this._request;
    }

    /**
     * Gets the router associated with the application.
     * @type {Colibri.Web.Router} The router associated with the application.
     */
    get Router() {
        return this._router;
    }

    /**
     * Gets the notices associated with the application.
     * @type {Colibri.UI.Notices} The notices associated with the application.
     */
    get Notices() {
        return this._notices;
    }

    /**
     * Gets the loader associated with the application.
     * @type {Colibri.UI.LoadingContainer} The loader associated with the application.
     */
    get Loader() {
        if(!this._loader) {
            this._loader = new Colibri.UI.LoadingContainer('app-loader', document.body);
        }
        return this._loader;
    }

    /**
     * Gets the confirm dialog associated with the application.
     * @type {Colibri.UI.ConfirmDialog} The confirm dialog associated with the application.
     */
    get Confirm() {
        return this._confirmDialog;
    }

    /**
     * Gets the prompt dialog associated with the application.
     * @type {Colibri.UI.PromptDialog} The prompt dialog associated with the application.
     */
    get Prompt() {
        return this._promptDialog;
    }
    
    /**
     * Gets the alert dialog associated with the application.
     * @type {Colibri.UI.AlertDialog} The alert dialog associated with the application.
     */
    get Alert() {
        return this._alertDialog;
    }

    /**
     * Gets the loading box associated with the application.
     * @type {Colibri.UI.Loading} The loading box associated with the application.
     */
    get Loading() {
        return this._loadingBox;
    }
    
    /**
     * Gets the loading ballun associated with the application.
     * @type {Colibri.UI.LoadingBallun} The loading ballun associated with the application.
     */
    get LoadingBallun() {
        return this._loadingBallun;
    }

    /**
     * Gets the comet associated with the application.
     * @type {Colibri.Web.Comet} The comet associated with the application.
     */
    get Comet() {
        return this._comet;
    }

    /**
     * Gets the browser storage associated with the application.
     * @type {Colibri.Common.BrowserStorage} The browser storage associated with the application.
     */
    get Browser() {
        return this._browser;
    }

    /**
     * Gets the browser session storage associated with the application.
     * @type {Colibri.Common.SessionStorage} The browser session storage associated with the application.
     */
    get Session() {
        return this._session;
    }

    /**
     * Gets the database associated with the application.
     * @type {Colibri.Web.IndexDB} The database associated with the application.
     */
    get Db() {
        return this._db;
    }

    /**
     * Gets the tooltip associated with the application.
     * @type {Colibri.UI.ToolTip} The tooltip associated with the application.
     */
    get ToolTip() {
        return this._customToolTip;
    }

    /**
     * Gets the device associated with the application.
     * @type {Colibri.Devices.Device} The device associated with the application.
     */
    get Device() {
        return this._device;
    }

    /**
     * Gets the native host facade, or null when no native host is connected.
     * @type {Colibri.Native.Device|null}
     * @public
     */
    get Native() {
        return this._nativeDevice;
    }

    /**
     * Connects the native host transport to Colibri.Native.Device.
     * @param {Object} transport Native or Electron bridge transport.
     * @returns {Colibri.Native.Device} Connected native device facade.
     * @public
     */
    InitializeNative(transport) {
        if (!Colibri.Native?.Bridge || !Colibri.Native?.Device) {
            throw new Error('Colibri.Native classes are not loaded');
        }
        this._nativeDevice?.Close();
        const bridge = new Colibri.Native.Bridge(transport);
        this._nativeDevice = new Colibri.Native.Device(bridge);
        return this._nativeDevice;
    }

    /**
     * Gets the remote domain associated with the application.
     * @type {string} The remote domain associated with the application.
     */
    get RemoteDomain() {
        return this._remoteDomain;
    }

    /**
     * Gets the authentication domain associated with the application.
     * @type {string} The authentication domain associated with the application.
     * @readonly
     */
    get AuthDomain() {
        return this._authDomain;
    }
    
    /**
     * Indicates whether the application is initialized.
     * @type {boolean} `true` if the application is initialized; otherwise, `false`.
     */
    get Initialized() {
        return this._initialized;
    }

    set Initialized(value) {
        this._initialized = value;
    }

    /**
     * Gets the date format used by the application.
     * @type {string|null} The date format used by the application, or `null` if not set.
     */
    get DateFormat() {
        return this._dateformat;
    }
    /**
     * Sets the date format used by the application.
     * @type {string} value - The date format to set.
     */
    set DateFormat(value) {
        this._dateformat = value;
    }
    /**
     * Gets the number format used by the application.
     * @type {string|null} The number format used by the application, or `null` if not set.
     */
    get NumberFormat() {
        return this._numberformat;
    }
    /**
     * Sets the number format used by the application.
     * @type {string} value - The number format to set.
     */
    set NumberFormat(value) {
        this._numberformat = value;
    }
    /**
     * Gets the currency used by the application.
     * @type {string|null} The currency used by the application, or `null` if not set.
     */
    get Currency() {    
        return this._currency;
    }
    /**
     * Sets the currency used by the application.
     * @type {string} value - The currency to set.
     */
    set Currency(value) {
        this._currency = value;
    }

    /**
     * Gets the CSRF token used by the application.
     * @type {string|null} The CSRF token used by the application, or `null` if not set.
     */
    get CsrfToken()
    {
        return this._csrfToken;
    }
    /**
     * Sets the CSRF token used by the application.
     * @type {string|null} value - The CSRF token to set.
     */
    set CsrfToken(value) {
        this._csrfToken = value;
    }

    /**
     * Is browser tab is active
     * @type {Boolean}
     */
    get isActive() {
        return this._isActive;
    }

    /**
     * Resets focus from input elements when the document is touched.
     */
    ResetFocusWhenTouchedApp() {
        document.addEventListener('touchstart', (event) => {
            const focused = document.activeElement;
            if (focused && focused.tagName === 'INPUT') {
                focused.blur();
            }
        });
    }

    /**
     * Sets the application settings.
     * @param {object} settings - The application settings to set.
     */
    SetSettings(settings) {
        this._applicationSettings = settings;
    }



}

/**
 * Created App object
 */
const App = new Colibri.App();