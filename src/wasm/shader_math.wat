(module
  (func (export "choose_tier") (param $avg_ms f64) (param $current i32) (param $max_tier i32) (result i32)
    (local $next i32)
    (local.set $next (local.get $current))
    (if (f64.gt (local.get $avg_ms) (f64.const 42))
      (then (local.set $next (i32.sub (local.get $current) (i32.const 1)))))
    (if (f64.lt (local.get $avg_ms) (f64.const 17))
      (then (local.set $next (i32.add (local.get $current) (i32.const 1)))))
    (if (i32.lt_s (local.get $next) (i32.const 0))
      (then (local.set $next (i32.const 0))))
    (if (i32.gt_s (local.get $next) (local.get $max_tier))
      (then (local.set $next (local.get $max_tier))))
    (local.get $next))

  (func (export "hash_seed") (param $seed i32) (param $index i32) (result i32)
    (local $x i32)
    (local.set $x
      (i32.xor
        (local.get $seed)
        (i32.mul (local.get $index) (i32.const -1640531527))))
    (local.set $x (i32.xor (local.get $x) (i32.shl (local.get $x) (i32.const 13))))
    (local.set $x (i32.xor (local.get $x) (i32.shr_u (local.get $x) (i32.const 17))))
    (local.set $x (i32.xor (local.get $x) (i32.shl (local.get $x) (i32.const 5))))
    (i32.and (local.get $x) (i32.const 2147483647))))
