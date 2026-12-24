# Changelog

## [1.41.1](https://github.com/FlowFuse/node-red-dashboard/compare/v1.41.0...v1.41.1) (2026-12-24)


### Bug Fixes

* Sanitize every ui-text value and HTML table cell ([da84cab](https://github.com/FlowFuse/node-red-dashboard/commit/da84cab88fa011ca368094bddf5b3f4bf62171a2))
* **ui-base:** load assets when reloading a nested page ([#2461](https://github.com/FlowFuse/node-red-dashboard/issues/2461)) ([f79bc4e](https://github.com/FlowFuse/node-red-dashboard/commit/f79bc4ed5347acb3aa24473c2efbfadb24959f8f))
* **ui-table:** HTML cells no longer render iframe, script or style blocks, use a ui-template for those ([da84cab](https://github.com/FlowFuse/node-red-dashboard/commit/da84cab88fa011ca368094bddf5b3f4bf62171a2))
* **ui:** ignore Enter key during IME composition in text input and notification prompt ([#2490](https://github.com/FlowFuse/node-red-dashboard/issues/2490)) ([8b90cb7](https://github.com/FlowFuse/node-red-dashboard/commit/8b90cb7826013b904c30bb2d905865265afd0166))
* Use a Map for the client store ([#2492](https://github.com/FlowFuse/node-red-dashboard/issues/2492)) ([cf61cd0](https://github.com/FlowFuse/node-red-dashboard/commit/cf61cd0501144137c1d635eace43dd7cfc87066b))

## [1.41.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.40.1...v1.41.0) (2026-12-17)


### Features

* [1028] Read socketIp from a configurable proxy header ([#2468](https://github.com/FlowFuse/node-red-dashboard/issues/2468)) ([2aee270](https://github.com/FlowFuse/node-red-dashboard/commit/2aee270d35535515c77979c5838a7ba89fae82ad))


### Bug Fixes

* [2487] Restore npm install after vue-router 5 bump ([#2488](https://github.com/FlowFuse/node-red-dashboard/issues/2488)) ([665d31a](https://github.com/FlowFuse/node-red-dashboard/commit/665d31aabbbc32cbca1cf50f0318ce9fb2b5d7cb))
* **ui-notification:** apply msg.ui_update.progressColor to the countdown bar ([#2463](https://github.com/FlowFuse/node-red-dashboard/issues/2463)) ([2b70271](https://github.com/FlowFuse/node-red-dashboard/commit/2b702714e5ce71c657f72cbb44249911a64fa63c))

## [1.40.1](https://github.com/FlowFuse/node-red-dashboard/compare/v1.40.0...v1.40.1) (2026-12-15)


### Bug Fixes

* keep clientId on ui-control presence events ([#2471](https://github.com/FlowFuse/node-red-dashboard/issues/2471)) ([33e61a8](https://github.com/FlowFuse/node-red-dashboard/commit/33e61a8f0a008ab10d1ca6e084d34263384a4a29))

## [1.40.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.39.0...v1.40.0) (2026-12-15)


### Features

* [1162] Add an option to disable the Debug View ([#2384](https://github.com/FlowFuse/node-red-dashboard/issues/2384)) ([b3c2654](https://github.com/FlowFuse/node-red-dashboard/commit/b3c2654f6664c9baa85b1b58250a633bb5d39d75))
* [1675] Update ui-table rows in place using a unique key ([#2379](https://github.com/FlowFuse/node-red-dashboard/issues/2379)) ([554ecd3](https://github.com/FlowFuse/node-red-dashboard/commit/554ecd33aaaebb798ce92080950aa066f9bf33e8))


### Bug Fixes

* align number input icon rendering ([#2153](https://github.com/FlowFuse/node-red-dashboard/issues/2153)) ([22d4476](https://github.com/FlowFuse/node-red-dashboard/commit/22d4476b958405819ddcc23d7e2e0ef74b1f740d))
* apply histogramBins defaults and lower clamp in histogramBinIndex ([#2422](https://github.com/FlowFuse/node-red-dashboard/issues/2422)) ([ad0cf28](https://github.com/FlowFuse/node-red-dashboard/commit/ad0cf281ff9201d8db8a5c65581b42d84372fc51))
* drop client data sent by the client ([#2470](https://github.com/FlowFuse/node-red-dashboard/issues/2470)) ([6a25c50](https://github.com/FlowFuse/node-red-dashboard/commit/6a25c50e89e9e2dccd35e3bcdcc32b7a4cfa1cde))
* require a connection token from _setup for socket connections ([#2469](https://github.com/FlowFuse/node-red-dashboard/issues/2469)) ([9e0441d](https://github.com/FlowFuse/node-red-dashboard/commit/9e0441d469b6808e73f7a9fc8baa594419cd9cab))
* **ui-audio:** use dynamically set source in player and warning ([#2424](https://github.com/FlowFuse/node-red-dashboard/issues/2424)) ([e9674da](https://github.com/FlowFuse/node-red-dashboard/commit/e9674da708fb5f9583456742aa7de6ec0ac44f48))
* **ui-form:** submit null instead of 0 for empty number fields ([#2421](https://github.com/FlowFuse/node-red-dashboard/issues/2421)) ([9697d53](https://github.com/FlowFuse/node-red-dashboard/commit/9697d53b762b5d254527c7026fd583392ac2a04d))
* **ui-notification:** keep the triggering topic when the notification closes ([#2464](https://github.com/FlowFuse/node-red-dashboard/issues/2464)) ([4d19d78](https://github.com/FlowFuse/node-red-dashboard/commit/4d19d78ef15a8704397f50b6c5a1f7fcd35ae887))
* **ui-number-input:** clamp and emit a zero value when min or max changes ([#2465](https://github.com/FlowFuse/node-red-dashboard/issues/2465)) ([fb229e2](https://github.com/FlowFuse/node-red-dashboard/commit/fb229e22ff8110e13bcfbd8398a458ab31064ee6))
* **ui-number-input:** persist msg.ui_update min, max and step server-side ([#2460](https://github.com/FlowFuse/node-red-dashboard/issues/2460)) ([0d61f1a](https://github.com/FlowFuse/node-red-dashboard/commit/0d61f1a5ebb9d5bf770aa4141caf28b7c4ba8149))
* **ui-switch:** honour msg.ui_update.passthru and decouple on the server ([#2456](https://github.com/FlowFuse/node-red-dashboard/issues/2456)) ([2391318](https://github.com/FlowFuse/node-red-dashboard/commit/239131839b51a20b9db96714bb999697e319c347))

## [1.39.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.38.0...v1.39.0) (2026-12-07)


### Features

* [1233] Allow fixed x-axis min/max on linear ui-chart axes ([#2390](https://github.com/FlowFuse/node-red-dashboard/issues/2390)) ([ddaf75c](https://github.com/FlowFuse/node-red-dashboard/commit/ddaf75c2014c676480aaf79ee3ee0f6fa4d72b0b))
* [976] Allow naming ui-chart series when Series is set to JSON ([#2385](https://github.com/FlowFuse/node-red-dashboard/issues/2385)) ([4e49840](https://github.com/FlowFuse/node-red-dashboard/commit/4e49840fd1d1996dcd1067a44ca5e90991b73cbd))


### Bug Fixes

* **layout:** [1645] resize widgets and groups in Firefox ([#2411](https://github.com/FlowFuse/node-red-dashboard/issues/2411)) ([3236bce](https://github.com/FlowFuse/node-red-dashboard/commit/3236bce4f735e9feb592ac1695ea838961a8eb40))
* preserve searchable dropdown selections on sync ([#2404](https://github.com/FlowFuse/node-red-dashboard/issues/2404)) ([a5d82ec](https://github.com/FlowFuse/node-red-dashboard/commit/a5d82eca04432c5e2fe96d65809b027fa4e99db4))
* **ui-button:** scale padding with widget width ([#2405](https://github.com/FlowFuse/node-red-dashboard/issues/2405)) ([83e26ab](https://github.com/FlowFuse/node-red-dashboard/commit/83e26abec3d44ba103e5f9626822ff4d9fd9df8c))
* **ui-chart:** honour msg y-axis property for number/string payloads ([#2393](https://github.com/FlowFuse/node-red-dashboard/issues/2393)) ([d998755](https://github.com/FlowFuse/node-red-dashboard/commit/d998755ba9324b3f8ea2a00056d2f916d5dd5eaf))
* **ui-chart:** preserve a histogram x-axis maximum of zero ([#2410](https://github.com/FlowFuse/node-red-dashboard/issues/2410)) ([454ba90](https://github.com/FlowFuse/node-red-dashboard/commit/454ba902d0fffe825148cb79fd4e183f46e09099))
* **ui-dropdown:** respect dynamic multiple selection mode ([#2415](https://github.com/FlowFuse/node-red-dashboard/issues/2415)) ([17785bd](https://github.com/FlowFuse/node-red-dashboard/commit/17785bdf274ff55d93ae5184638c54e0d919dcfc))
* **ui-file-input:** validate every selected file size ([#2403](https://github.com/FlowFuse/node-red-dashboard/issues/2403)) ([00cd572](https://github.com/FlowFuse/node-red-dashboard/commit/00cd572078303a4bac766bd0127a4683b5ef52bd))
* **ui-group:** preserve hidden titles in legacy flows ([#2397](https://github.com/FlowFuse/node-red-dashboard/issues/2397)) ([68a0c19](https://github.com/FlowFuse/node-red-dashboard/commit/68a0c193ff9fd0d710c938b361d87478361ad4e5))
* **ui-notification:** apply configured and dynamic CSS classes ([#2407](https://github.com/FlowFuse/node-red-dashboard/issues/2407)) ([ceb09bc](https://github.com/FlowFuse/node-red-dashboard/commit/ceb09bc1e6793d58def6876adc789c0a9576c982))
* **ui-number-input:** preserve precision for small steps ([#2401](https://github.com/FlowFuse/node-red-dashboard/issues/2401)) ([bcc2050](https://github.com/FlowFuse/node-red-dashboard/commit/bcc20509db54c7fb7ea49beddbfcb1272409a292))
* **ui-slider:** anchor text input rounding to the minimum ([#2402](https://github.com/FlowFuse/node-red-dashboard/issues/2402)) ([11b6bcf](https://github.com/FlowFuse/node-red-dashboard/commit/11b6bcff89267428c5982382b8dbca05ec0df768))

## [1.38.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.37.0...v1.38.0) (2026-11-30)


### Features

* [1125] Let ui-link open in a new browser tab ([#2380](https://github.com/FlowFuse/node-red-dashboard/issues/2380)) ([e3dd1ba](https://github.com/FlowFuse/node-red-dashboard/commit/e3dd1ba3e8d463a7d43076c122900719dccc19e1))
* [2376] Show and hide tabs with ui-control ([#2382](https://github.com/FlowFuse/node-red-dashboard/issues/2382)) ([ba1ac24](https://github.com/FlowFuse/node-red-dashboard/commit/ba1ac24df33bc67a06f8093bbaa7a120bab33539))
* [2377] Option to render "No Tab" groups above the tab bar ([#2383](https://github.com/FlowFuse/node-red-dashboard/issues/2383)) ([33b8843](https://github.com/FlowFuse/node-red-dashboard/commit/33b88433016cb913396331cc77add97248b3b699))


### Bug Fixes

* **ui-audio:** preserve zero TTS volume and pitch ([#2396](https://github.com/FlowFuse/node-red-dashboard/issues/2396)) ([0234597](https://github.com/FlowFuse/node-red-dashboard/commit/0234597ffd6a87ed022cb302dbc6ac44a9de2ef2))
* **ui-chart:** preserve fractional histogram bin widths ([#2398](https://github.com/FlowFuse/node-red-dashboard/issues/2398)) ([2c7dd1d](https://github.com/FlowFuse/node-red-dashboard/commit/2c7dd1de339b9f94a7fca1296bcdaf8f3dd3c490))
* **ui-template:** expand self-closed custom tags before HTML parsing ([#2389](https://github.com/FlowFuse/node-red-dashboard/issues/2389)) ([8b68ad6](https://github.com/FlowFuse/node-red-dashboard/commit/8b68ad6520ea82082bdb58d33221d5e9dc652dac))

## [1.37.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.36.1...v1.37.0) (2026-11-13)


### Features

* [2319] Add an optional input field to ui-notification ([#2381](https://github.com/FlowFuse/node-red-dashboard/issues/2381)) ([9cc9ba0](https://github.com/FlowFuse/node-red-dashboard/commit/9cc9ba0af54660be9d5ead316ad555da7ee155eb))
* [2372] Emit a ui-control event on tab change ([#2378](https://github.com/FlowFuse/node-red-dashboard/issues/2378)) ([ab8b4ce](https://github.com/FlowFuse/node-red-dashboard/commit/ab8b4cea86f99ab901e8d1608a631105bb5baff8))
* add multiple-selection dropdown element to ui-form ([#2374](https://github.com/FlowFuse/node-red-dashboard/issues/2374)) ([9323ac0](https://github.com/FlowFuse/node-red-dashboard/commit/9323ac0c0d673b7406487dce83f95ab6f6d1eb24))


### Bug Fixes

* handle IPv6 hosts when saving dashboard layouts ([#2365](https://github.com/FlowFuse/node-red-dashboard/issues/2365)) ([593aac5](https://github.com/FlowFuse/node-red-dashboard/commit/593aac575c1fc95eb359e42916a17134ed3586dd))

## [1.36.1](https://github.com/FlowFuse/node-red-dashboard/compare/v1.36.0...v1.36.1) (2026-11-10)


### Bug Fixes

* [2367] Sort widgets with order 0 first, matching the editor ([#2368](https://github.com/FlowFuse/node-red-dashboard/issues/2368)) ([5c0db09](https://github.com/FlowFuse/node-red-dashboard/commit/5c0db09cd52ab3dcd35decd6ecd989f353339818))
* Log elementSizer deprecation to the Node-RED log ([#2369](https://github.com/FlowFuse/node-red-dashboard/issues/2369)) ([96f0179](https://github.com/FlowFuse/node-red-dashboard/commit/96f017905aab1324a506aa35e0acfa8a1302ca62))

## [1.36.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.35.0...v1.36.0) (2026-11-05)


### Features

* [2352] Add navigate, popup and modal click actions to ui-button ([#2353](https://github.com/FlowFuse/node-red-dashboard/issues/2353)) ([d8dbed3](https://github.com/FlowFuse/node-red-dashboard/commit/d8dbed3e27cbef4f3a120bfe60994a2efc8ccec0))
* Simplify navigate, show, hide, enable, disable by adding design time options to ui-control ([#2351](https://github.com/FlowFuse/node-red-dashboard/issues/2351)) ([1fb54c7](https://github.com/FlowFuse/node-red-dashboard/commit/1fb54c788d92881866d126f31631b7b98195acc2))


### Bug Fixes

* [2363] Keep subflow instance layout order when editing the instance ([#2364](https://github.com/FlowFuse/node-red-dashboard/issues/2364)) ([7438aad](https://github.com/FlowFuse/node-red-dashboard/commit/7438aadf15ca8162c7fee3f3964c951a46f335e6))

## [1.35.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.34.1...v1.35.0) (2026-11-03)


### Features

* [1944] Let dialog groups receive messages while closed ([#2342](https://github.com/FlowFuse/node-red-dashboard/issues/2342)) ([3c3976e](https://github.com/FlowFuse/node-red-dashboard/commit/3c3976e37426e7bd0b85343dfd7431cd13847538))
* [2343] Contrib dashboard nodes get Width/Height/Order inputs in subflows   ([#2344](https://github.com/FlowFuse/node-red-dashboard/issues/2344)) ([be2d2c1](https://github.com/FlowFuse/node-red-dashboard/commit/be2d2c1a9690e26bb897c024b55721e2251b481f))
* [2343] Deprecate elementSizer in favor of ffElementSizer ([#2358](https://github.com/FlowFuse/node-red-dashboard/issues/2358)) ([f6b9d1c](https://github.com/FlowFuse/node-red-dashboard/commit/f6b9d1c37ede423e733a65d1d2b7b62c792be3bb))


### Bug Fixes

* [1371] Re-attach custom socket handlers to open tabs after deploy ([#2347](https://github.com/FlowFuse/node-red-dashboard/issues/2347)) ([2e6a06c](https://github.com/FlowFuse/node-red-dashboard/commit/2e6a06c6e888a52ddef241f7f5faff8df588a8b6))

## [1.34.1](https://github.com/FlowFuse/node-red-dashboard/compare/v1.34.0...v1.34.1) (2026-10-27)


### Bug Fixes

* [2332] Load the ui-template Vue editor without a plugin so Node-RED 3.0 starts ([#2333](https://github.com/FlowFuse/node-red-dashboard/issues/2333)) ([4c5f821](https://github.com/FlowFuse/node-red-dashboard/commit/4c5f8215d321fc99f30af8168fdbb5c43130a435))

## [1.34.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.33.0...v1.34.0) (2026-10-22)


### Features

* script and style support in the ui-template code editor ([#2291](https://github.com/FlowFuse/node-red-dashboard/issues/2291)) ([215bca8](https://github.com/FlowFuse/node-red-dashboard/commit/215bca8463faaab8acb15b7c31357fd87658ab2f))
* Vue and Vuetify editing in the ui-template code editor ([#2290](https://github.com/FlowFuse/node-red-dashboard/issues/2290)) ([c0be053](https://github.com/FlowFuse/node-red-dashboard/commit/c0be053478c523feab2ea7b303b4d45df03ed00d))


### Bug Fixes

* "Connection Lost" notification remains on screen after reconnecting ([#2294](https://github.com/FlowFuse/node-red-dashboard/issues/2294)) ([f224fce](https://github.com/FlowFuse/node-red-dashboard/commit/f224fce6beb5c0af20e8188858f419eb7a84a683))
* [2318] Dashboard keeps disconnecting when a widget's history has more than 10 Buffers ([#2323](https://github.com/FlowFuse/node-red-dashboard/issues/2323)) ([3fd73a8](https://github.com/FlowFuse/node-red-dashboard/commit/3fd73a87c074fa36245c67eae11d3d0ca2a920e7))

## [1.33.0](https://github.com/FlowFuse/node-red-dashboard/compare/v1.32.0...v1.33.0) (2026-10-06)


### Features

* [1679] Add multiple groups per tab  ([#2259](https://github.com/FlowFuse/node-red-dashboard/issues/2259)) ([2ceb6c9](https://github.com/FlowFuse/node-red-dashboard/commit/2ceb6c9ac85706e46bb12a6a6256d7e921b36ba0))
* [2269] ui-chart clones its whole series on every message ([#2270](https://github.com/FlowFuse/node-red-dashboard/issues/2270)) ([61d06a2](https://github.com/FlowFuse/node-red-dashboard/commit/61d06a2986a83e7647aeaa275499d5ff7449b495))


### Bug Fixes

* Dashboard enters infinite reload loop when base URL differs only by case (/Dashboard/ vs /dashboard/) ([#2278](https://github.com/FlowFuse/node-red-dashboard/issues/2278)) ([034c8a5](https://github.com/FlowFuse/node-red-dashboard/commit/034c8a5157ca31d004e89175f9201a6906268fdd))
