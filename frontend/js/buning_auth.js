/**
 * 登录 / 注册页脚本（同一份代码，按 window.BUNING_MODE 区分）
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 * 说明：表单校验用正则 + 失焦即时提示；提交前统一校验
 */
(function () {
  'use strict';
  var B = window.BUNING;
  var MODE = window.BUNING_MODE || 'login';
  B.header('');

  var RULE = {
    username: /^[a-zA-Z][a-zA-Z0-9_]{3,19}$/,
    password: /^.{6,20}$/,
    phone: /^1[3-9]\d{9}$/
  };

  function mark(id, isErr) {
    var f = document.getElementById(id);
    if (f) f.classList.toggle('is-err', !!isErr);
    return !isErr;
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  /* ---------- 登录 ---------- */
  if (MODE === 'login') {
    var form = document.getElementById('bnLoginForm');
    var okUser = false, okPwd = false;

    document.getElementById('bnUsername').addEventListener('blur', function () {
      okUser = mark('bnFieldUser', !RULE.username.test(val('bnUsername')));
    });
    document.getElementById('bnPassword').addEventListener('blur', function () {
      okPwd = mark('bnFieldPwd', !RULE.password.test(val('bnPassword')));
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      okUser = mark('bnFieldUser', !RULE.username.test(val('bnUsername')));
      okPwd = mark('bnFieldPwd', !RULE.password.test(val('bnPassword')));
      if (!okUser || !okPwd) { B.toast('请先修正表单'); return; }

      var btn = document.getElementById('bnSubmit');
      btn.disabled = true; btn.textContent = '登录中…';
      B.api('/api/buning/user/login', {
        method: 'POST',
        body: { username: val('bnUsername'), password: val('bnPassword') }
      }).then(function (data) {
        B.saveLogin(data);
        B.toast('登录成功');
        var from = B.q('from');
        setTimeout(function () {
          location.href = from ? decodeURIComponent(from) : 'profile.html';
        }, 500);
      }).catch(function () {
        btn.disabled = false; btn.textContent = '登 录';
      });
    });
  }

  /* ---------- 注册 ---------- */
  if (MODE === 'register') {
    var form2 = document.getElementById('bnRegForm');

    var checks = {
      bnUsername: function () { return mark('bnFieldUser', !RULE.username.test(val('bnUsername'))); },
      bnPassword: function () { return mark('bnFieldPwd', !RULE.password.test(val('bnPassword'))); },
      bnPassword2: function () {
        return mark('bnFieldPwd2', val('bnPassword2') === '' || val('bnPassword2') !== val('bnPassword'));
      },
      bnPhone: function () {
        var v = val('bnPhone');
        return mark('bnFieldPhone', v !== '' && !RULE.phone.test(v));
      }
    };

    Object.keys(checks).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('blur', checks[id]);
    });

    form2.addEventListener('submit', function (e) {
      e.preventDefault();
      var allOk = true;
      Object.keys(checks).forEach(function (id) { if (!checks[id]()) allOk = false; });
      if (!allOk) { B.toast('请先修正表单'); return; }

      var btn = document.getElementById('bnSubmit');
      btn.disabled = true; btn.textContent = '注册中…';
      B.api('/api/buning/user/register', {
        method: 'POST',
        body: {
          username: val('bnUsername'),
          password: val('bnPassword'),
          nickname: val('bnNickname'),
          phone: val('bnPhone')
        }
      }).then(function () {
        B.toast('注册成功，正在跳转登录');
        setTimeout(function () { location.href = 'login.html'; }, 800);
      }).catch(function () {
        btn.disabled = false; btn.textContent = '注 册';
      });
    });
  }
})();
