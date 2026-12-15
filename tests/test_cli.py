import pytest

from namegen.cli import main


@pytest.fixture
def model_path(tmp_path):
    names = tmp_path / "names.txt"
    names.write_text("\n".join(["anna", "hanna", "nana", "ana", "hana", "hannah"]), encoding="utf-8")
    path = tmp_path / "model.json"
    assert main(["train", str(names), "-o", str(path), "--hidden", "6", "--epochs", "3"]) == 0
    return path


def test_train_writes_a_model_and_reports_progress(tmp_path, capsys):
    names = tmp_path / "names.txt"
    names.write_text("bob\nbobby\nrob\n", encoding="utf-8")
    path = tmp_path / "model.json"

    assert main(["train", str(names), "-o", str(path), "--hidden", "4", "--epochs", "2"]) == 0

    assert path.is_file()
    assert "epoch   2" in capsys.readouterr().out


def test_generate_prints_names_with_the_prefix(model_path, capsys):
    capsys.readouterr()
    args = ["generate", "ha", "-m", str(model_path), "-n", "4", "-t", "1.5", "--seed", "1"]
    assert main(args) == 0
    names = capsys.readouterr().out.split()
    assert len(names) == 4
    assert all(name.startswith("Ha") for name in names)


def test_generate_is_reproducible_with_a_seed(model_path, capsys):
    capsys.readouterr()
    args = ["generate", "-m", str(model_path), "-n", "3", "--seed", "9"]
    main(args)
    first = capsys.readouterr().out
    main(args)
    assert capsys.readouterr().out == first


def test_generate_reports_bad_prefix(model_path, capsys):
    assert main(["generate", "x!", "-m", str(model_path)]) == 1
    assert "not in the vocabulary" in capsys.readouterr().err


def test_generate_reports_missing_model(tmp_path, capsys):
    assert main(["generate", "-m", str(tmp_path / "nope.json")]) == 1
    assert "model file not found" in capsys.readouterr().err
