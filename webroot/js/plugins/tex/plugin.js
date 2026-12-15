/**
 * Tex - plugin
 */
// add tinymce plugin
tinymce.PluginManager.add('tex', function(editor, url) {
  //　セレクタなど
  var vals = {
    iptTextArea: '#tex-text',
    tex_elm_class: 'tex-char'
  };

  // 値が更新された時の処理
  var srcChange = function(e) {

  };

  // HTMLエスケープ（< > & を含むTeXでも壊れないように）
  var escapeHtml = function(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
  };

   // プレビュー表示（iframe内でMathJax 4を動かす）
  var preview = function() {
    var txt = $(vals.iptTextArea).val() || '';
    var iframe = document.getElementById('tex-preview-ifr');
    if (!iframe) {
      console.error('Tex preview: iframe が見つかりません');
      return false;
    }
    var w = iframe.contentWindow;

    // 2回目以降：MathJaxは読み込み済みなので、中身だけ差し替える
    if (w.MathJax && w.MathJax.startup && w.MathJax.typesetPromise) {
      var box = w.document.getElementById('math');
      var show = function() { box.style.visibility = 'visible'; };
      w.MathJax.startup.promise = w.MathJax.startup.promise
          .then(function() {
            box.style.visibility = 'hidden';   // 変換中は隠す
            w.MathJax.typesetClear([box]);
            box.textContent = '$$ ' + txt + ' $$';
            return w.MathJax.typesetPromise([box]);
          })
          .then(show, function(err) {
            show();
            console.error('Tex preview error:', err);
          });
      return false;
    }

    // 初回：MathJax入りのページを書き込む
    var html =
        '<!DOCTYPE html><html><head>' +
        '<meta charset="utf-8">' +
        '<base href="' + editor.documentBaseURI.getURI() + '">' +
        '<script>MathJax = {' +
            "tex: {inlineMath: [['$$', '$$'], ['\\\\(', '\\\\)']]," +
            "displayMath: [['\\\\[', '\\\\]']]}," +
            // 最初の変換が終わったら表示する
            'startup: {pageReady: function() {' +
              "var show = function() { document.getElementById('math').style.visibility = 'visible'; };" +
              'return MathJax.startup.defaultPageReady().then(show, show);' +
            '}}' +
        '};<\/script>' +
        '<script async src="' + editor.settings.nc3Configs.mathjax_js + '"><\/script>' +
        '<style>body{margin:0;padding:5px;background:#ddd;font-size:14px;}</style>' +
        '</head><body>' +
        '<div id="math" style="visibility:hidden">$$ ' + escapeHtml(txt) + ' $$</div>' +
        '</body></html>';

    var doc = w.document;
    doc.open();
    doc.write(html);
    doc.close();
    return false;
  };

  // domクリック時ダイアログ表示(TODO:使用するならば)
  var setWysiwygTextEvent = function() {
    $(editor.getDoc()).on('click', function(e) {
      console.debug('Editor was clicked: ' + e.target);
      if ($(e.target).hasClass('tex-char')) {
        var txt = $(e.target).text();
        var rep = txt.replace(/\$\$|\$\$/g, '');
        showDialog();
      }
    });
  };

  // フォーム部品
  var generalFormItems = function(val) {
    return [
      {
        type: 'label',
        text: 'TeX表記文字を入力してください',
        forId: 'tex-text'
      },
      {
        id: 'tex-text',
        type: 'textbox',
        minHeight: 90,
        name: 'tex',
        value: val,
        multiline: true,
        onchange: srcChange
      },
      {
        type: 'button',
        text: 'Preview',
        maxWidth: 100,
        align: 'center',
        onclick: preview
      },
      {
        type: 'panel',
        id: 'tex-preview',
        minHeight: 80,
        html: '<iframe id="tex-preview-ifr" src="about:blank" frameborder="0"' +
            ' style="width:100%;height:80px;border:0;background:#ddd;"></iframe>'
      }
    ];
  };

  // ダイアログ表示
  var showDialog = function(text) {
    var selectedNode = editor.selection.getNode(), val = '';
    var isTarget = selectedNode.tagName == 'SPAN' &&
        editor.dom.hasClass(selectedNode, vals.tex_elm_class) == true;
    if (isTarget) {
      val = selectedNode.innerText.replace(/\$\$|\$\$/g, '');
    }

    editor.windowManager.open({
      title: 'Tex',
      layout: 'flex',
      direction: 'column',
      align: 'stretch',
      padding: 10,
      spacing: 10,
      id: 'tex-dialog',
      body: generalFormItems(val),
      width: 400,
      height: 300,
      onsubmit: function(e) {
        var txt = e.data.tex;
        // 再編集の場合
        if (isTarget) {
          selectedNode.innerText = '$$ ' + txt + ' $$';
        }
        // 新規挿入の場合
        else {
          var dom = editor.dom.createHTML(
              'span',
              {class: vals.tex_elm_class},
              '$$ ' + txt + ' $$'
              );
          var e = tinymce.activeEditor.execCommand(
              'mceInsertContent',
              false,
              dom
              );
        }
      }
    });
  };

  // コマンド登録
  editor.addCommand('mceTex', showDialog);

  // windowへのボタン登録
  editor.addButton('tex', {
    tooltip: 'Tex',
    id: 'tex-btn',
    stateSelector: '.' + vals.tex_elm_class,
    onclick: showDialog,
    image: editor.settings.nc3Configs.tex_icon
  });

  // setWysiwygTextEvent();
});
