# Changelog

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
