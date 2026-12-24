# საქართველოს გზებზე

3D სამანქანო თამაში: ოცდაექვსი მანქანა, ტიუნინგი, გაძლიერება, ცხრა ტური საქართველოს გზებზე და ქუთაისის ცენტრის თავისუფალი რუკა ნამდვილი ქუჩებით. მუშაობს ინტერნეტის გარეშე Windows-ზე, Linux-სა და Android-ზე.

## ჩამოტვირთვა

| სისტემა | ფაილი | ზომა |
| --- | --- | --- |
| Windows 10 და 11 (64-ბიტიანი) | [ჩამოტვირთვა](https://github.com/temo1029/sakartvelos-gzebze/raw/downloads/Sakartvelos-Gzebze-Windows.exe) | 98 MB |
| Android 7 ან უფრო ახალი | [ჩამოტვირთვა](https://github.com/temo1029/sakartvelos-gzebze/raw/downloads/Sakartvelos-Gzebze-Android.apk) | 0,5 MB |
| Linux (64-ბიტიანი) | [ჩამოტვირთვა](https://github.com/temo1029/sakartvelos-gzebze/raw/downloads/Sakartvelos-Gzebze-Linux.AppImage) | 95 MB |

### Windows

1. ჩამოტვირთე `Sakartvelos-Gzebze-Windows.exe` და გახსენი. დაყენება არ სჭირდება.
2. თუ გამოჩნდა „Windows protected your PC“, დააჭირე **More info**, მერე **Run anyway**. ეს გაფრთხილება ჩნდება, რადგან აპს ფასიანი ხელმოწერა არ აქვს.
3. პირველი გაშვება შეიძლება ცოტა დიდხანს გაგრძელდეს.

### Android

1. ტელეფონში ჩამოტვირთე `Sakartvelos-Gzebze-Android.apk` და გახსენი.
2. თუ ტელეფონმა გკითხა, ბრაუზერს მიეცი უცნობი აპების დაყენების უფლება.
3. დაბრუნდი უკან და დააჭირე დაყენებას.

### Linux

1. ჩამოტვირთე `Sakartvelos-Gzebze-Linux.AppImage`.
2. ფაილის თვისებებში ჩართე გაშვების უფლება და გახსენი, ან ტერმინალში ჩაწერე:

```sh
chmod +x Sakartvelos-Gzebze-Linux.AppImage
./Sakartvelos-Gzebze-Linux.AppImage
```

თუ შეცდომაში FUSE წერია, გაუშვი ასე:

```sh
./Sakartvelos-Gzebze-Linux.AppImage --appimage-extract-and-run
```

## მართვა

| ღილაკი | მოქმედება |
| --- | --- |
| ↑ | გაზი |
| ← → | საჭე |
| ↓ | მუხრუჭი |
| Space | ნიტრო |
| H | სიგნალი |
| C | კამერა |
| P | პაუზა |
| F11 | სრული ეკრანი (კომპიუტერზე) |

ტელეფონზე ღილაკები ეკრანზეა.

## პროგრესი

თამაში ქულებს, მანქანებს და რეკორდებს თავისით ინახავს. სხვა მოწყობილობაზე გადასატანად გარაჟში დააჭირე „შენახვას“, დააკოპირე კოდი და იქ ჩატვირთე.

## გამოყენებული ნამუშევრები

- [three.js](https://threejs.org) r128, MIT ლიცენზია
- ქუთაისის რუკის მონაცემები: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-ის მონაწილეები, ODbL
- [Noto Sans Georgian](https://fonts.google.com/noto), SIL Open Font License 1.1
