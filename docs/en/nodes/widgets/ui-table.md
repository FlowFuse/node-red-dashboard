---
description: Display and manage complex datasets with ease using the ui-table widget in FlowFuse Dashboard.
props:
    Group: Defines which group of the UI Dashboard this widget will render in.
    Size: Controls the width of the button with respect to the parent group. Maximum value is the width of the group.
    Label: The text shown above the table, labelling what the table is showing.
    Max Rows: Defines the maximum number of data-rows to render in the table. Excess rows will be available through pagination control. Set to "0" for no pagination.
    Action: Determines what happens when new data arrives. "Append" adds the new rows to the existing rows, "Replace" replaces all existing rows with the new rows.
    Unique Key: Only used when "Action" is "Append". The name of a property that uniquely identifies each row (e.g. "id"). Incoming rows that match an existing row on this property will replace that row instead of being appended. See <a href="#updating-rows">Updating Rows</a>.
    Breakpoint: Controls when a table will render, instead, as a card, with each column from a row rendering as a row in a larger, contain a row, for a single entry.The breakpoint is measured based on the <b>width of the table</b>, not the width of the screen.
    Selection: Provides three options for table interaction - "None", "Click" and "Checkbox"
    Show Search: Defines whether or not to show a search bar above the table. Will permit searching and filtering across all columns.
    Auto Columns: If checked, then the columns are calculated automatically based on the contents of received messages.
    Deselect: If checked, then the selected rows will be deselected automatically when the rows are replaced by other rows.
    Columns: If "Auto Columns" is false, then these columns are used when rendering the table instead.
dynamic:
    Class:
        payload: msg.class
        structure: ["String"]
---

<script setup>
    import { ref } from 'vue'

    import ExampleCellTypes from '../../../examples/ui-table-cell-types.json'

    import FlowViewer from '../../../components/FlowViewer.vue'
    import AddedIn from '../../../components/AddedIn.vue'
    import TryDemo from "./../../../components/TryDemo.vue";

    const examples = ref({
      'cellTypes': ExampleCellTypes
    })
</script>


<TryDemo href="table">

# Data Table `ui-table` <AddedIn version="0.4.0" />

</TryDemo>

## Sending Data

Renders a set of data in a tabular format. Expects an input (`msg.payload`) in the format of:

```json
[{
    "colA": "A",
    "colB": "Hello",
    "colC": 3
}, {
    "colA": "B",
    "colB": "World",
    "colC": 5
}]
```

The table will be rendered with columns `colA`, `colB` and `colC`, unless "Columns" are explicitly defined on the node, with "Auto Columns" toggled off.

You can also send a single piece of data to append to the existing table, in this case, the `ui-table` expects an input (`msg.payload`) in the format of:

```json
{
    "colA": "A",
    "colB": "Hello",
    "colC": 3
}
```

### Updating Rows <AddedIn version="1.40.0" />

When "Action" is set to "Append", you can also update rows that are already in the table, without needing to send the full table again. To do this, set the "Unique Key" property to the name of a property that uniquely identifies each row, e.g. `id`.

With a "Unique Key" of `id`, and the following data already in the table:

```json
[{
    "id": 1,
    "name": "Pump",
    "status": "Running"
}, {
    "id": 2,
    "name": "Fan",
    "status": "Running"
}]
```

Sending the following `msg.payload`:

```json
[{
    "id": 2,
    "name": "Fan",
    "status": "Stopped"
}, {
    "id": 3,
    "name": "Valve",
    "status": "Open"
}]
```

will update the "Fan" row in place, and append a new row for "Valve". A single object can be sent too.

Rows are matched using strict equality, so `1` and `"1"` are treated as different values. Rows that do not have a value for the "Unique Key" property are always appended.

### Clear Data

You can send an empty array to clear the table.

```json
[]
```

Messages without a `msg.payload`, e.g. those that only set `msg.class` or `msg.enabled`, leave the rows in the table as they are.

## Properties

<PropsTable/>

### Selection

- **None**: No selection is allowed. The table will just display the data.
- **Click**: The full row becomes a clickable entity, and the `ui-table` node will _output the full object_ associated to a row when clicked.
- **Checkbox**: Each row has a checkbox, and the `ui-table` node will _output an array of objects_ associated to the checked rows when a checkbox is selected.


The respective events will output the following:

```json
{
    "payload": <full row object>,
    "action": "row_click" | "multiselect"
}
```

You can also add a [Button](#interaction-buttons) cell type and have events emitted that way too.

### Responsiveness <AddedIn version="1.15.0" />

The _"Breakpoint"_ property for UI table gives you control over when a table will switch to "mobile" mode, and render reach row of data as a card. This is useful when you have a lot of columns, and the table is too wide to fit on a mobile screen. The breakpoint is measured based on the **width of the table**, not the width of the screen.

![Desktop View of a UI Table example](/images/node-examples/ui-table-responsiveness-desktop.png)
_Desktop View of a UI Table example_

![Mobile View of the same UI Table](/images/node-examples/ui-table-responsiveness-mobile.png)
_Mobile View of the same UI Table_

The breakpoint can be defined in one of three ways:

- **defaults**: Select from one of the predefined breakpoints (xs, sm, md, lg).
- **px**: Manually define a `px` value that the table will switch to mobile mode at once it breaches that width.
- **none**: Always render as rows of data in a table, never switch to "Mobile" view.

### Configuring Columns

![Screenshot of the configuration options available for column types in Node-RED](/images/node-examples/ui-table-column-config.png "Screenshot of the configuration options available for column types in Node-RED"){data-zoomable}
_Screenshot of the configuration options available for column types in Node-RED_

If you toggle "off" the "Auto Columns" option, you will have more control to define the columns for your table. For each column, you can define the following:

- **Value**: The value to use for rendering the control. Typically, you would provide a key to the value in the data row object but it can be changed to provide a fixed string value.
- **Label**: The text to display in the column header.
- **Width**: The width of the column, can be in `px`, `%`, or any other valid CSS sizing.
- **Align:** The alignment of the text in the column. Can be `Left`, `Center`, or `Right`. Note that some columns do look odd with "Center" alignment as the header does also contain space for the sorting icon.
- **Type**: Defines the cell's type and controls how your data will be rendered for this column.

### Cell Types <AddedIn version="1.10.0" />

![An example of a ui-table displaying various of the cell types available](/images/node-examples/ui-table-cell-types.png "An example of a ui-table displaying various of the cell types available"){data-zoomable}
_An example of a ui-table displaying various of the cell types available_

- **Text**: Renders the cell as plain text.
- **HTML**: Will respect new line breaks (e.g. `\n`) and basic HTML tags.
- **Link**: Renders the cell as a hyperlink. The `Link` field should contain the URL to link to.
- **Color**: Renders the cell as a colored box. The `Color` field should contain a valid CSS color.
- **Tick/Cross**: Renders the cell as a tick or cross. The `Value` field should contain a boolean (`true`/`false`) value.
- **Progress**: Renders the cell as a progress bar. The `Value` field should contain a number between 0 and 100.
- **Sparkline - Trend**: Renders the cell as a small line chart without axes. The `Value` field should contain an array of numbers to be plotted.
- **Sparkline - Bar**: Renders the cell as a small bar chart without axes. The `Value` field should contain an array of numbers to be plotted.
- **Button**: Renders a clickable button in the cell. The label of the button will be either the `row[key]` or the fixed string entered on the manual column configuration.
- **Row Number**: Renders the row number into the cell.
- **Image**: Renders the cell as an image. The "Image" value provided should be a valid URL.  A data url is also supported for base64 encoded images. When an invalid url is specified, an empty space will appear.
- **Date & Time**: Renders a timestamp as a locale date and time. The value can be an epoch (seconds or milliseconds), an ISO-8601 string, or a `Date`. Formatting uses the viewer's own browser locale and timezone, so a UTC timestamp displays in local time.
- **Date**: As **Date & Time**, but shows the date only.
- **Time**: As **Date & Time**, but shows the time only.

#### Interaction: Buttons

The `Button` cell type will render a clickable button in the cell. The label of the button will be the corresponding value in your row for the provided `key`. When the button is clicked, the `ui-table` node will output:

```
{
    "payload": <full row object>
    "column": <column key>
    "action": "button_click"
}
```

Given the `action` and `column` keys, you can determine which button was clicked and use the `payload` to determine which row it was associated with.

#### Example

<FlowViewer :flow="examples['cellTypes']" height="200px"/>

## Dynamic Properties

<DynamicPropsTable/>

## Table Configuration

### Search & Filter

The `ui-table` node can be configured to include a search bar above the table. This will allow users to search and filter across all columns, and automatically search across all columns when you type.

Search matches the underlying cell value, not the rendered output. Columns that render their value differently — `Date & Time`, `Date`, `Time`, `Color`, `Progress`, and the sparklines — are therefore searched by their raw data (e.g. the epoch number), not the displayed text.

#### Example

![Example of a Data Table with Search & Filter](/images/node-examples/ui-table-search.png "Example of a Data Table with Search & Filter"){data-zoomable}
*Example of a Data Table with Search & Filter" enabled.*

### Interaction

Example that show how a table will appear with different selection types chosen.

#### Default - No Selection Events

![Example of a Data Table](/images/node-examples/ui-table.png "Example of a Data Table"){data-zoomable}
*Example of a rendered data table in a Dashboard.*

#### Multi-Selection
![Example of a table that has "Multi Selection" enabled](/images/node-examples/ui-table-multi.png "Example of a table that has 'Multi Selection' enabled"){data-zoomable}
*Example of a table that has "Multi Selection" enabled.*

#### Single Row Selection

![Example of a data table that enables a row to be selected/clicked](/images/node-examples/ui-table-click.png "Example of a data table that enables a row to be selected/clicked"){data-zoomable}
*Example of a data table that enables a row to be selected/clicked.*

### Pagination

![Example of a Paginated Table](/images/node-examples/ui-table-pagination.png "Example of a Paginated Table"){data-zoomable}
*Example of a paginated table which has 10 rows of data, but with "Max Rows" set to 5.*

If you want to hide the pagination ("Items per page") options, then you can set "Max Rows" to 0.

## Custom Styling & Content

If you're looking to add more customisation to how your data is rendered, you can do so by building your own data table inside a `ui-template`. Check out [this example](../../user/template-examples.md#custom-tables) for more details.
