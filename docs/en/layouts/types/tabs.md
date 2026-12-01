---
description: Render a page's groups in a tabbed view, with one or more groups per tab
---
<script setup>
    import AddedIn from '../../../components/AddedIn.vue'
</script>

# Layout: Tabs <AddedIn version="1.15.0" />

Rather than rendering groups side-by-side (as per Fixed and Grid layouts) or above and below each other (as per Notebook layout), the Tabs layout renders them in a tabbed view for the page. By default each group is its own tab.

![Tabs Layout](../../../assets/images/layout-tabs.gif){data-zoomable}
*An example UI rendered using the "Tabs" Layout, showing each "Group" as a Tab.*

## Multiple Groups per Tab <AddedIn version="1.33.0" />

1. In the `ui-page` config, add tabs to the **Tabs** list. Drag to reorder.
2. In each `ui-group` config, pick a **Tab**.

You can also drag groups between tabs, and reorder tabs, in the Dashboard 2.0 sidebar's [Layout](../../user/sidebar.md#layout) tab.

Groups in the same tab render side-by-side with their titles, as in the [Grid](./grid.md) layout. Any group without a tab still gets a tab of its own, placed after the page's tabs, unless the page [renders these groups above the tabs](#groups-above-the-tabs).

To show or hide a tab, use [`pageTabs`](../../nodes/widgets/ui-control.md#show-hide-tabs) with `ui-control`.

To react when a user changes tab, use the [`tab` event](../../nodes/widgets/ui-control.md#tab-change) from `ui-control`.

Note that it's not currently possible to navigate to a page with a a particular tab open. The page will always open with the first tab selected.

## Groups Above the Tabs <AddedIn version="1.38.0" />

To keep some groups visible whichever tab is selected, e.g. a header with status or controls:

1. In the `ui-page` config, set **No tab** to "Groups render above the tabs".
2. Leave the **Tab** of those groups set to "None".

The groups without a tab then render above the tab bar, side-by-side with their titles as in the [Grid](./grid.md) layout, instead of getting a tab of their own. They aren't counted in the `tab` index of [`ui-control` tab events](../../nodes/widgets/ui-control.md#tab-change). If every group on the page is without a tab, the tab bar isn't shown.

## Controlling Width & Columns

Each tab will always render the full width of the screen. The "width" of each group then defines the number of columns that will be available within the tab.

For example, if you have a group with a width of 6, and two charts, each with a width of 3, they will render side-by-side within the tab, at 50% of the screen's width. If you then changed the group's width to be 12, the two charts would instead only take up 25% of the screen width each.

In a tab with several groups, each group's width is instead a share of the page's columns, as in the Grid layout.

## Breakpoints

Depending on the screen size, the number of default columns rendered will change. Here you can see examples of the columns rendered at three breakpoints:

![Guidelines demonstrating the columns rendered in the "Grid" Layout](../../../assets/images/layout-grid-columns.png){data-zoomable}
_Guidelines demonstrating the columns rendered in the "Grid" Layout at different screen sizes_

The exact breakpoints used can be configured in the [page's settings](../../nodes/config/ui-page.md#breakpoints).

Also, because Tab layouts render groups at the full width of the screen, the number of columns _within_ the group is driven by the _minimum_ of the group's columns/width and the page's columns. So, in a case where a Group has 9 columns, if the page layout enforces 6 columns due to the breakpoint, it will render with 6. If however, the group's width is 6, and the page breakpoint defines 12 columns, the group will still render at 6.